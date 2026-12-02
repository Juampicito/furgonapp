package cl.furgonapp.cobertura;

import cl.furgonapp.compartido.ErrorDeNegocio;
import java.util.List;


/**
 * DOMICILIO DENTRO DE LA ZONA AZUL. contienePunto decide cobertura; validarPoligono rechaza zonas inválidas o cruzadas.
 */
public final class GeometriaDelTerritorio {
  /** Calcula la orientación de tres puntos: el signo permite detectar cruces entre los bordes del polígono. */
  private static double productoCruzado(PuntoGeografico a, PuntoGeografico b, PuntoGeografico c) {
    return (b.longitude-a.longitude)*(c.latitude-a.latitude)-(b.latitude-a.latitude)*(c.longitude-a.longitude);
  }
  /** Reconoce puntos sobre un segmento con tolerancia numérica; un domicilio en el borde se considera cubierto. */
  private static boolean estaSobreElBorde(PuntoGeografico a, PuntoGeografico b, PuntoGeografico p) {
    return Math.abs(productoCruzado(a,b,p)) < 1e-10 && p.longitude >= Math.min(a.longitude,b.longitude)-1e-10 && p.longitude <= Math.max(a.longitude,b.longitude)+1e-10 && p.latitude >= Math.min(a.latitude,b.latitude)-1e-10 && p.latitude <= Math.max(a.latitude,b.latitude)+1e-10;
  }
  /** Usa cruces de un rayo horizontal para decidir si el domicilio está dentro del polígono. Acepta también puntos en el borde. */
  public static boolean contienePunto(List<PuntoGeografico> polygon, Double latitude, Double longitude) {
    if (latitude == null || longitude == null || !Double.isFinite(latitude) || !Double.isFinite(longitude) || polygon.size() < 3) return false;
    var point = new PuntoGeografico(latitude, longitude);
    boolean inside = false;
    for (int i=0,j=polygon.size()-1;i<polygon.size();j=i++) {
      var a=polygon.get(j); var b=polygon.get(i);
      if(estaSobreElBorde(a,b,point)) return true;
      if((a.latitude>latitude)!=(b.latitude>latitude) && longitude < (b.longitude-a.longitude)*(latitude-a.latitude)/(b.latitude-a.latitude)+a.longitude) inside=!inside;
    }
    return inside;
  }
  /** Exige de 3 a 100 puntos válidos, área distinta de cero, sin puntos consecutivos repetidos ni bordes que se crucen. */
  public static void validarPoligono(List<PuntoGeografico> points) {
    if(points == null || points.size()<3 || points.size()>100) throw ErrorDeNegocio.bad("Dibuja una zona de entre 3 y 100 puntos.");
    double area=0;
    for(int i=0;i<points.size();i++) {
      var a=points.get(i); var b=points.get((i+1)%points.size());
      if(!Double.isFinite(a.latitude)||!Double.isFinite(a.longitude)||Math.abs(a.latitude)>90||Math.abs(a.longitude)>180) throw ErrorDeNegocio.bad("La zona contiene coordenadas inválidas.");
      if(a.latitude==b.latitude && a.longitude==b.longitude) throw ErrorDeNegocio.bad("Elimina los puntos repetidos de la zona.");
      area += a.longitude*b.latitude-b.longitude*a.latitude;
      for(int j=i+1;j<points.size();j++) {
        if(j==i+1 || (i==0 && j==points.size()-1)) continue;
        var c=points.get(j);var d=points.get((j+1)%points.size());
        if(estaSobreElBorde(a,b,c)||estaSobreElBorde(a,b,d)||estaSobreElBorde(c,d,a)||estaSobreElBorde(c,d,b)||(productoCruzado(a,b,c)*productoCruzado(a,b,d)<0 && productoCruzado(c,d,a)*productoCruzado(c,d,b)<0)) throw ErrorDeNegocio.bad("Los bordes de la zona no pueden cruzarse. Ajusta los puntos del mapa.");
      }
    }
    if(Math.abs(area)<1e-10) throw ErrorDeNegocio.bad("La zona debe encerrar un área; separa los puntos del mapa.");
  }
}
