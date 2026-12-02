package cl.furgonapp;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import cl.furgonapp.compartido.Repositorios;
import cl.furgonapp.autenticacion.LimiteIntentosDeAcceso;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Ejecuta el script Node real contra la API Spring y una H2 aislada, sin abrir sockets. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:carga;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=0")
@ActiveProfiles("test")
@AutoConfigureMockMvc
@DirtiesContext
class CargaDatosIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  @Autowired Repositorios r;
  @Autowired LimiteIntentosDeAcceso limite;

  @Test
  @Timeout(90)
  void cargaReanudableSinDuplicadosNiCambiosEnCuentasOriginales() throws Exception {
    var originales = new HashMap<UUID, String>();
    for (var u : r.users().findAll()) originales.put(u.id, json.writeValueAsString(u));
    var originalDrivers = new HashMap<UUID, String>();
    for (var d : r.drivers().findAll()) originalDrivers.put(d.id, d.status.name());
    var root = Path.of(System.getProperty("user.dir")).toAbsolutePath().getParent();
    Process proceso;
    try {
      proceso = new ProcessBuilder("node", root.resolve("scripts/pruebas/probar-carga-sin-puertos.mjs").toString())
        .redirectError(ProcessBuilder.Redirect.INHERIT).start();
    } catch (IOException error) {
      Assumptions.abort("Esta prueba requiere Node.js 20.9 o superior.");
      return;
    }
    try (var entrada = new BufferedReader(new InputStreamReader(proceso.getInputStream(), StandardCharsets.UTF_8));
         var salida = new BufferedWriter(new OutputStreamWriter(proceso.getOutputStream(), StandardCharsets.UTF_8))) {
      boolean terminado = false;
      String linea;
      while ((linea = entrada.readLine()) != null) {
        var peticion = json.readTree(linea);
        if (peticion.path("terminado").asBoolean()) { terminado = true; break; }
        if (peticion.path("avanzarVentana").asBoolean()) {
          // Representa el fin de la ventana de 15 minutos SOLO en esta prueba aislada.
          // La API real devuelve antes su HTTP 429; el script debe pedir esperar para llegar aquí.
          synchronized (limite) {
            ((Map<?, ?>) ReflectionTestUtils.getField(limite, "attempts")).clear();
          }
          salida.write("{}\n");
          salida.flush();
          continue;
        }
        String ruta = "/api" + peticion.get("ruta").asText();
        String metodo = peticion.get("metodo").asText();
        MockHttpServletRequestBuilder builder;
        if (peticion.hasNonNull("archivo")) {
          var archivo = peticion.get("archivo");
          var multipart = multipart(ruta).file(new MockMultipartFile(
            "file", archivo.get("nombre").asText(), archivo.get("mime").asText(),
            Base64.getDecoder().decode(archivo.get("data").asText())));
          if (archivo.hasNonNull("type")) multipart.param("type", archivo.get("type").asText());
          builder = multipart;
        } else {
          builder = request(HttpMethod.valueOf(metodo), ruta);
          if (peticion.hasNonNull("datos")) builder.contentType("application/json").content(json.writeValueAsBytes(peticion.get("datos")));
        }
        if (!peticion.path("token").asText().isEmpty()) builder.header("Authorization", "Bearer " + peticion.get("token").asText());
        var respuesta = mvc.perform(builder).andReturn().getResponse();
        salida.write(json.writeValueAsString(Map.of("status", respuesta.getStatus(), "body", respuesta.getContentAsString(StandardCharsets.UTF_8))));
        salida.newLine();
        salida.flush();
      }
      assertThat(terminado).as("Node completó las comprobaciones de carga y repetición").isTrue();
      assertThat(proceso.waitFor(10, TimeUnit.SECONDS)).isTrue();
      assertThat(proceso.exitValue()).isZero();
    } finally { proceso.destroyForcibly(); }
    for (var u : r.users().findAll())
      if (originales.containsKey(u.id)) assertThat(json.writeValueAsString(u)).isEqualTo(originales.get(u.id));
    for (var d : r.drivers().findAll())
      if (originalDrivers.containsKey(d.id)) assertThat(d.status.name()).isEqualTo(originalDrivers.get(d.id));
  }
}
