import React, { useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { Form } from "react-bootstrap";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import customMarkerIcon from '../../src/assets/marker.png';
import { Link } from "react-router-dom";
import { t } from "i18next";

// Fix iconos Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});
const iconoPersonalizado = L.icon({
  iconUrl: customMarkerIcon,
  iconSize: [35, 40],       // ancho, alto en píxeles
  iconAnchor: [15, 40],     // punto desde donde se "ancla" el marcador (centro abajo)
  popupAnchor: [0, -40],    // punto donde aparece el popup respecto al icono
  shadowUrl: null
});
// Provincias, municipios y coordenadas
const provincias = {
  "Madrid": ["Madrid", "Alcalá de Henares", "Getafe"],
  "Barcelona": ["Barcelona", "Badalona", "Terrassa"],
  "Valencia": ["Valencia", "Gandía", "Torrent"],
  "Málaga": ["Málaga", "Marbella", "Ronda", "Antequera", "Fuengirola", "Estepona"]
};

const coordenadas = {
    "Madrid": [40.4168, -3.7038],
    "Alcalá de Henares": [40.4810, -3.3639],
    "Getafe": [40.3083, -3.7327],
    "Barcelona": [41.3874, 2.1686],
    "Badalona": [41.4500, 2.2500],
    "Terrassa": [41.5632, 2.0089],
    "Valencia": [39.4699, -0.3763],
    "Gandía": [38.9686, -0.1819],
    "Torrent": [39.4370, -0.4662],
    "Málaga": [36.7213, -4.4214],
    "Marbella": [36.5101, -4.8825],
    "Ronda": [36.7423, -5.1671],
    "Antequera": [37.0185, -4.5594],
    "Fuengirola": [36.5397, -4.6244],
    "Estepona": [36.4277, -5.1459]
  };
  

  const asociaciones = {
    "Málaga": [
      { nombre: "Asociación Patitas", coords: [36.7255, -4.4173] },
      { nombre: "Refugio Animal Málaga", coords: [36.7200, -4.4300] },
      { nombre: "Huellas de Amor", coords: [36.7100, -4.4450] },
      { nombre: "Protectora San Francisco", coords: [36.7300, -4.4000] }
    ],
    "Marbella": [
      { nombre: "SOS Animales Marbella", coords: [36.5071, -4.8800] },
      { nombre: "Refugio Felino Costa", coords: [36.5150, -4.8700] },
      { nombre: "Vida Animal Marbella", coords: [36.5020, -4.8950] },
      { nombre: "Patitas en Adopción", coords: [36.5200, -4.8650] }
    ],
    "Ronda": [
      { nombre: "Huellas Rondeñas", coords: [36.7400, -5.1650] },
      { nombre: "El Arca de Ronda", coords: [36.7470, -5.1700] },
      { nombre: "Refugio de Ronda", coords: [36.7350, -5.1550] },
      { nombre: "Amigos de Ronda Animal", coords: [36.7500, -5.1800] }
    ],
    "Antequera": [
      { nombre: "Protectora Antequera Sur", coords: [37.0250, -4.5700] },
      { nombre: "Amigos de Cuatro Patas", coords: [37.0100, -4.5500] },
      { nombre: "Corazón Animal", coords: [37.0300, -4.5600] },
      { nombre: "Colitas Felices", coords: [37.0200, -4.5450] }
    ],
    "Fuengirola": [
      { nombre: "Almas Peludas", coords: [36.5350, -4.6150] },
      { nombre: "Fuengirola Animal Rescue", coords: [36.5450, -4.6350] },
      { nombre: "Peluditos Costa del Sol", coords: [36.5400, -4.6100] },
      { nombre: "Refugio Huellas Fuengirola", coords: [36.5300, -4.6200] }
    ],
    "Estepona": [
      { nombre: "Refugio Estepona Feliz", coords: [36.4300, -5.1500] },
      { nombre: "SOS Peluditos Estepona", coords: [36.4250, -5.1350] },
      { nombre: "Asociación Animal Vida Nueva", coords: [36.4350, -5.1450] },
      { nombre: "Patitas Estepona", coords: [36.4200, -5.1300] }
    ]
  };
  

// Componente interno para controlar el mapa
const MapaControlador = ({ centro, zoom }) => {
    const map = useMap();
    map.setView(centro, zoom);
    return null;
  };
  

const SearchByLocation = () => {
  const [provincia, setProvincia] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [posicion, setPosicion] = useState([40.4168, -3.7038]);
  const [zoom, setZoom] = useState(13);

  // Refs para los popups
  const popupRefs = useRef([]);

  const handleProvinciaChange = (e) => {
    setProvincia(e.target.value);
    setMunicipio("");
  };

  const handleMunicipioChange = (e) => {
    const selected = e.target.value;
    setMunicipio(selected);
  
    if (selected === "__toda__") {
      // Obtener todas las asociaciones y centrar en la primera
      const municipiosProvincia = provincias[provincia];
      const primerMunicipioConAsos = municipiosProvincia.find(mun => asociaciones[mun]?.length > 0);
      if (primerMunicipioConAsos && asociaciones[primerMunicipioConAsos][0]) {
        setPosicion(asociaciones[primerMunicipioConAsos][0].coords);
      }
      setZoom(10); // alejar
    } else if (coordenadas[selected]) {
      setPosicion(coordenadas[selected]);
      setZoom(13); // zoom normal
    }
  };
  
  
  

  const asociacionesMunicipio =
  municipio === "__toda__"
    ? provincias[provincia]
        .flatMap((mun) => asociaciones[mun] || [])
    : asociaciones[municipio] || [];


  // Cuando clicas una asociación en la lista
  const centrarEnAsociacion = (coords, index) => {
    setPosicion(coords);
    setTimeout(() => {
      popupRefs.current[index]?.openPopup();
    }, 300); // Espera para asegurar que el mapa se mueva
  };

  return (
    <div className="container-fluid mt-4">
      <div className="row" style={{ minHeight: "80vh" }}>
        {/* Sidebar */}
        <div className="col-md-4 bg-light p-4 border-end d-flex flex-column">
            <Link to="/" className="btn btn-outline-primary col-md-3 mt-3">
            {t("back.home")}
            </Link>
          <h5>Buscar por ubicación</h5>
          <Form.Group className="mb-3">
            <Form.Label>Provincia</Form.Label>
            <Form.Select value={provincia} onChange={handleProvinciaChange}>
              <option value="">Selecciona una provincia</option>  
              {Object.keys(provincias).map((prov) => (
                <option key={prov} value={prov}>{prov}</option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Municipio</Form.Label>
            <Form.Select
                value={municipio}
                onChange={handleMunicipioChange}
                disabled={!provincia}
            >
                <option value="">Selecciona un municipio</option>
                <option value="__toda__">Toda la provincia</option>
                {provincia && provincias[provincia].map((mun) => (
                <option key={mun} value={mun}>{mun}</option>
                ))}
            </Form.Select>
         </Form.Group>

          {/* Lista de asociaciones */}
          <div className="mt-3">
            <h6>
            {municipio === "__toda__"
                ? `Protectoras en toda la provincia de ${provincia}`
                : municipio
                ? `Protectoras en ${municipio}`
                : "Selecciona una ubicación"}
            </h6>

            <div style={{ maxHeight: "400px", overflowY: "auto" }}>
              {asociacionesMunicipio.length === 0 ? (
                <p>No hay asociaciones registradas.</p>
              ) : (
                <ul className="list-group">
                  {asociacionesMunicipio.map((aso, index) => (
                    <li
                      className="list-group-item list-group-item-action"
                      key={index}
                      onClick={() => centrarEnAsociacion(aso.coords, index)}
                      style={{ cursor: "pointer" }}
                    >
                      {aso.nombre}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Mapa */}
        <div className="col-md-8 p-0 d-none d-md-block">
          <MapContainer center={posicion} zoom={zoom} style={{ height: "100%", width: "100%" }}>
            <MapaControlador centro={posicion}  zoom={zoom}/>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {/* Marcador central del municipio */}
            <Marker position={posicion}>
              <Popup>{municipio || "Ubicación inicial"}</Popup>
            </Marker>
            {/* Marcadores de asociaciones */}
            {asociacionesMunicipio.map((aso, i) => (
              <Marker
                key={i}
                position={aso.coords}
                ref={(el) => (popupRefs.current[i] = el)}
                icon={iconoPersonalizado}
              >
                <Popup>
                  <div className="text-center">
                    <strong>{aso.nombre}</strong>
                    <br />
                    <Link
                      to="/"
                      state={{ association: aso.nombre }}
                      className="btn btn-sm btn-primary mt-2"
                    >
                      Ver asociación
                    </Link>

                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default SearchByLocation;
