package cl.furgonapp.cobertura;

import cl.furgonapp.compartido.ErrorDeNegocio;
import java.util.List;


/**
 * DOMICILIO DENTRO DE LA ZONA AZUL. contienePunto decide cobertura; validarPoligono rechaza zonas inválidas o cruzadas.
 */
public final class GeometriaDelTerritorio {
  /** Calcula la orientación de tres puntos: el signo permite detectar cruces entre los bordes del polígono. */
  // Calcula la orientación de tres puntos para reconocer alineaciones y cruces de segmentos.
  private static double productoCruzado(/* vértice o punto representado por latitud y longitud */ PuntoGeografico a, /* vértice o punto representado por latitud y longitud */ PuntoGeografico b, /* vértice o punto representado por latitud y longitud */ PuntoGeografico c) {
    // Trata longitud como X y latitud como Y: (Bx-Ax)(Cy-Ay) - (By-Ay)(Cx-Ax) es el producto
    // cruzado que indica orientación.
    return (b.longitude-a.longitude)*(c.latitude-a.latitude)-(b.latitude-a.latitude)*(c.longitude-a.longitude);
  }
  /** Reconoce puntos sobre un segmento con tolerancia numérica; un domicilio en el borde se considera cubierto. */
  // Comprueba alineación y límites del segmento con una tolerancia para decimales.
  private static boolean estaSobreElBorde(/* vértice o punto representado por latitud y longitud */ PuntoGeografico a, /* vértice o punto representado por latitud y longitud */ PuntoGeografico b, /* vértice o punto representado por latitud y longitud */ PuntoGeografico p) {
    // Primero exige alineación aproximada; luego comprueba que el punto no esté más allá de los
    // extremos del segmento.
    return Math.abs(productoCruzado(a,b,p)) < 1e-10 && p.longitude >= Math.min(a.longitude,b.longitude)-1e-10 && p.longitude <= Math.max(a.longitude,b.longitude)+1e-10 && p.latitude >= Math.min(a.latitude,b.latitude)-1e-10 && p.latitude <= Math.max(a.latitude,b.latitude)+1e-10;
  }
  /** Usa cruces de un rayo horizontal para decidir si el domicilio está dentro del polígono. Acepta también puntos en el borde. */
  // Comprueba pertenencia al polígono contando cruces de un rayo horizontal; incluye el borde.
  public static boolean contienePunto(/* vértices de la zona de cobertura, en su orden de dibujo */ List<PuntoGeografico> polygon, /* latitud, entre -90 y 90 */ Double latitude, /* longitud, entre -180 y 180 */ Double longitude) {
    // Descarta una comprobación geográfica sin coordenadas válidas o sin suficientes vértices para
    // formar una zona.
    if (latitude == null || longitude == null || !Double.isFinite(latitude) || !Double.isFinite(longitude) || polygon.size() < 3) return false;
    // Representa el domicilio que se quiere comprobar con la misma estructura de coordenadas que
    // los vértices.
    var point = new PuntoGeografico(latitude, longitude);
    // El algoritmo de ray casting alterna este booleano por cada cruce del rayo: termina true con
    // una cantidad impar de cruces.
    boolean inside = false;
    // Recorre los lados del polígono; el índice anterior o el módulo une también el último vértice
    // con el primero.
    for (int i=0,j=polygon.size()-1;i<polygon.size();j=i++) {
      // Extremo del borde actual del polígono; longitud funciona como X y latitud como Y.
      var a=polygon.get(j); /* Extremo del borde actual del polígono; longitud funciona como X y latitud como Y. */ var b=polygon.get(i);
      // Si el domicilio cae exactamente sobre un borde, lo considera cubierto y termina la
      // comprobación.
      if(estaSobreElBorde(a,b,point)) return true;
      // Si el rayo horizontal cruza este segmento, alterna interior/exterior; un número impar de
      // cruces significa que el punto está dentro.
      if((a.latitude>latitude)!=(b.latitude>latitude) && longitude < (b.longitude-a.longitude)*(latitude-a.latitude)/(b.latitude-a.latitude)+a.longitude) inside=!inside;
    }
    // Entrega el resultado de pertenencia calculado por los cruces del rayo, incluyendo los puntos
    // sobre el borde.
    return inside;
  }
  /** Exige de 3 a 100 puntos válidos, área distinta de cero, sin puntos consecutivos repetidos ni bordes que se crucen. */
  // Valida número de vértices, coordenadas, área y ausencia de intersecciones antes de guardar la
  // zona.
  public static void validarPoligono(/* vértices cuya geometría se validará */ List<PuntoGeografico> points) {
    // Detiene esta operación si se cumple la condición: Dibuja una zona de entre 3 y 100 puntos.
    if(points == null || points.size()<3 || points.size()>100) throw ErrorDeNegocio.bad("Dibuja una zona de entre 3 y 100 puntos.");
    // Acumula el doble del área con la fórmula por vértices; al final se comprueba que no sea
    // prácticamente cero.
    double area=0;
    // Recorre los lados del polígono; el índice anterior o el módulo une también el último vértice
    // con el primero.
    for(int i=0;i<points.size();i++) {
      // Extremo del borde actual del polígono; longitud funciona como X y latitud como Y.
      var a=points.get(i); /* Extremo del borde actual del polígono; longitud funciona como X y latitud como Y. */ var b=points.get((i+1)%points.size());
      // Detiene esta operación si se cumple la condición: La zona contiene coordenadas inválidas.
      if(!Double.isFinite(a.latitude)||!Double.isFinite(a.longitude)||Math.abs(a.latitude)>90||Math.abs(a.longitude)>180) throw ErrorDeNegocio.bad("La zona contiene coordenadas inválidas.");
      // Detiene esta operación si se cumple la condición: Elimina los puntos repetidos de la zona.
      if(a.latitude==b.latitude && a.longitude==b.longitude) throw ErrorDeNegocio.bad("Elimina los puntos repetidos de la zona.");
      // Fórmula del cordón: acumula el área con los vértices consecutivos. Aquí solo importa que su
      // valor absoluto no sea casi cero.
      area += a.longitude*b.latitude-b.longitude*a.latitude;
      // Compara el borde actual con los siguientes para detectar cruces, omitiendo los vecinos que
      // comparten vértice.
      for(int j=i+1;j<points.size();j++) {
        if(j==i+1 || (i==0 && j==points.size()-1)) continue;
        // Extremo de otro borde con el que se comprobará una posible intersección.
        var c=points.get(j);/* Extremo de otro borde con el que se comprobará una posible intersección. */ var d=points.get((j+1)%points.size());
        // Detiene esta operación si se cumple la condición: Los bordes de la zona no pueden
        // cruzarse. Ajusta los puntos del mapa.
        if(estaSobreElBorde(a,b,c)||estaSobreElBorde(a,b,d)||estaSobreElBorde(c,d,a)||estaSobreElBorde(c,d,b)||(productoCruzado(a,b,c)*productoCruzado(a,b,d)<0 && productoCruzado(c,d,a)*productoCruzado(c,d,b)<0)) throw ErrorDeNegocio.bad("Los bordes de la zona no pueden cruzarse. Ajusta los puntos del mapa.");
      }
    }
    // Detiene esta operación si se cumple la condición: La zona debe encerrar un área; separa los
    // puntos del mapa.
    if(Math.abs(area)<1e-10) throw ErrorDeNegocio.bad("La zona debe encerrar un área; separa los puntos del mapa.");
  }
}
