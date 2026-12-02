package cl.furgonapp;
import cl.furgonapp.cobertura.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class TerritoryTest {
  List<PuntoGeografico> square = List.of(new PuntoGeografico(-33.5,-70.61),new PuntoGeografico(-33.5,-70.59),new PuntoGeografico(-33.48,-70.59),new PuntoGeografico(-33.48,-70.61));
  @Test void includesInteriorAndBoundaryButNotOtherAddressesInSameCommune() {
    GeometriaDelTerritorio.validarPoligono(square);
    assertThat(GeometriaDelTerritorio.contienePunto(square,-33.49,-70.60)).isTrue();
    assertThat(GeometriaDelTerritorio.contienePunto(square,-33.5,-70.60)).isTrue();
    assertThat(GeometriaDelTerritorio.contienePunto(square,-33.5,-70.61)).isTrue();
    assertThat(GeometriaDelTerritorio.contienePunto(square,-33.47,-70.60)).isFalse();
    assertThat(GeometriaDelTerritorio.contienePunto(square,null,null)).isFalse();
  }
  @Test void rejectsCrossedDegenerateAndInvalidPolygons() {
    assertThatThrownBy(() -> GeometriaDelTerritorio.validarPoligono(List.of(square.get(0),square.get(2),square.get(1),square.get(3)))).isInstanceOf(RuntimeException.class);
    assertThatThrownBy(() -> GeometriaDelTerritorio.validarPoligono(List.of(new PuntoGeografico(1,1),new PuntoGeografico(2,2),new PuntoGeografico(3,3)))).isInstanceOf(RuntimeException.class);
    assertThatThrownBy(() -> GeometriaDelTerritorio.validarPoligono(List.of(square.get(0),square.get(0),square.get(1)))).isInstanceOf(RuntimeException.class);
    assertThatThrownBy(() -> GeometriaDelTerritorio.validarPoligono(List.of(new PuntoGeografico(Double.NaN,1),square.get(1),square.get(2)))).isInstanceOf(RuntimeException.class);
  }
  @Test void respectsConcaveIndentation() {
    var concave=List.of(new PuntoGeografico(0,0),new PuntoGeografico(0,4),new PuntoGeografico(4,4),new PuntoGeografico(2,2),new PuntoGeografico(4,0));
    GeometriaDelTerritorio.validarPoligono(concave);
    assertThat(GeometriaDelTerritorio.contienePunto(concave,1.0,2.0)).isTrue();
    assertThat(GeometriaDelTerritorio.contienePunto(concave,3.0,2.0)).isFalse();
  }
}
