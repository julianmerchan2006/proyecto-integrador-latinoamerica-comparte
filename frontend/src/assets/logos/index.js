import banderaArgentina from './bandera-argentina.png';
import banderaChile from './bandera-chile.png';
import banderaEcuador from './bandera-ecuador.png';
import logoPrincipal from './logo-principal.png';
import logoBlanco from   './logo-blanco.png';

const banderasPais = {
  argentina: banderaArgentina,
  chile: banderaChile,
  ecuador: banderaEcuador
};

// Función que varios componentes siguen usando
export function getLogosPais(slug) {
  const key = slug?.toLowerCase();
  return {
    logo: logoPrincipal,
    logoBlanco: logoBlanco,
    bandera: banderasPais[key] || null,
  };
}



export {
  banderaArgentina,
  banderaChile,
  banderaEcuador,
  logoPrincipal,
  logoBlanco,
  banderasPais,
};