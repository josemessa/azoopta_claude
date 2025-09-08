import React, { useEffect, useMemo, useState } from "react";
import {
  GoogleMap,
  Marker,
  InfoWindow,
  useLoadScript,
  MarkerClusterer,
} from "@react-google-maps/api";
import { Form, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import customMarkerIcon from "../../src/assets/marker.png";

const API = import.meta.env.VITE_API_URL;
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const mapContainerStyle = { width: "100%", height: "100%" };
const defaultCenter = { lat: 40.4168, lng: -3.7038 };
const defaultZoom = 6;

// Extraer coordenadas
const getLatLng = (e) => {
  const loc = e?.location;
  if (loc?.type === "Point" && Array.isArray(loc.coordinates)) {
    const [lng, lat] = loc.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  return null;
};

const SearchByLocation = () => {
  const { t } = useTranslation();
  const [provincia, setProvincia] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [center, setCenter] = useState(defaultCenter);
  const [zoom, setZoom] = useState(defaultZoom);
  const [selectedMarkerId, setSelectedMarkerId] = useState(null);

  // Cargar TODAS las entidades al inicio
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/entity?active=true`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
          },
        });
        if (!res.ok) throw new Error(await res.text());
        const json = await res.json();
        setEntities(Array.isArray(json) ? json : json.data || []);
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar las entidades");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Provincias y municipios
  const { provincias, municipiosPorProvincia } = useMemo(() => {
    const provSet = new Set();
    const muniMap = new Map();
    entities.forEach((e) => {
      const prov = (e.province || "").trim();
      const city = (e.city || "").trim();
      if (!prov) return;
      provSet.add(prov);
      if (!muniMap.has(prov)) muniMap.set(prov, new Set());
      if (city) muniMap.get(prov).add(city);
    });
    const provs = Array.from(provSet).sort((a, b) => a.localeCompare(b, "es"));
    const muniObj = {};
    for (const [p, set] of muniMap.entries()) {
      muniObj[p] = Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
    }
    return { provincias: provs, municipiosPorProvincia: muniObj };
  }, [entities]);

  // Filtrar entidades
  const entidadesFiltradas = useMemo(() => {
    if (!provincia) return entities;
    const enProvincia = entities.filter(
      (e) => (e.province || "").trim() === provincia
    );
    if (!municipio || municipio === "__toda__") return enProvincia;
    return enProvincia.filter((e) => (e.city || "").trim() === municipio);
  }, [entities, provincia, municipio]);

  // Ajustar centro del mapa
  useEffect(() => {
    if (!provincia) {
      setCenter(defaultCenter);
      setZoom(defaultZoom);
      return;
    }
    const cand = entidadesFiltradas.find((e) => getLatLng(e));
    const coords = cand ? getLatLng(cand) : null;
    if (coords) {
      setCenter(coords);
      setZoom(municipio && municipio !== "__toda__" ? 12 : 9);
    } else {
      setCenter(defaultCenter);
      setZoom(defaultZoom);
    }
  }, [provincia, municipio, entidadesFiltradas]);

  const handleProvinciaChange = (e) => {
    setProvincia(e.target.value);
    setMunicipio("");
  };

  const handleMunicipioChange = (e) => {
    setMunicipio(e.target.value);
  };

  // Cargar Google Maps
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });
  if (!isLoaded) return <div>Cargando mapa...</div>;

  return (
    <div className="container-fluid">
      <div className="row mb-5" style={{ minHeight: "80vh" }}>
        {/* Filtros */}
        <div className="col-md-4 bg-primary text-white p-4 border-end d-flex flex-column">
          <Link to="/" className="btn btn-warning col-md-4 mb-3">
            ⬅️ {t("back.home")}
          </Link>

          <h5>{t("locationSearch.title")}</h5>

          <Form.Group className="mb-3">
            <Form.Label>{t("locationSearch.province")}</Form.Label>
            <Form.Select
              value={provincia}
              onChange={handleProvinciaChange}
              disabled={loading || !!err}
            >
              <option value="">{t("locationSearch.selectProvince")}</option>
              {provincias.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>{t("locationSearch.city")}</Form.Label>
            <Form.Select
              value={municipio}
              onChange={handleMunicipioChange}
              disabled={!provincia || loading || !!err}
            >
              <option value="">{t("locationSearch.selectCity")}</option>
              <option value="__toda__">
                {t("locationSearch.allProvince")}
              </option>
              {(municipiosPorProvincia[provincia] || []).map((mun) => (
                <option key={mun} value={mun}>
                  {mun}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </div>

        {/* Mapa con Clustering */}
        <div className="col-md-8 p-0 d-none d-md-block">
          <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={center}
            zoom={zoom}
          >
        <MarkerClusterer
  options={{
    gridSize: 20,
    minimumClusterSize: 2,
    styles: [
      
      {
        url: "https://raw.githubusercontent.com/googlemaps/v3-utility-library/master/markerclustererplus/images/m2.png",
        width: 56,
        height: 55,
        textColor: "#000000",
        textSize: 14,
      },
    
    ],
  }}
>


              {(clusterer) =>
                entidadesFiltradas.map((e) => {
                  const coords = getLatLng(e);
                  if (!coords) return null;
                  return (
                    <Marker
                      key={e._id}
                      position={coords}
                      clusterer={clusterer}
                      icon={{
                        url: customMarkerIcon,
                        scaledSize: new window.google.maps.Size(35, 40),
                        anchor: new window.google.maps.Point(15, 40),
                      }}
                      onClick={() => setSelectedMarkerId(e._id)}
                    >
                      {selectedMarkerId === e._id && (
                        <InfoWindow
                          onCloseClick={() => setSelectedMarkerId(null)}
                        >
                          <div className="text-center">
                            {e.logo && (
                              <img
                                src={`${API}${e.logo}`}
                                alt={e.name}
                                className="mb-2 border"
                                style={{
                                  width: 50,
                                  height: 50,
                                  objectFit: "cover",
                                  borderRadius: "50%",
                                }}
                              />
                            )}
                            <strong>{e.name}</strong>
                            {e.full_address && (
                              <div className="small mt-1">{e.full_address}</div>
                            )}
                            <br />
                            <Link
                              to={`/shelter/${e.slug}`}
                              state={{ associationId: e._id }}
                              className="btn btn-sm btn-primary mt-2"
                            >
                              {t("locationSearch.seeShelter")}
                            </Link>
                          </div>
                        </InfoWindow>
                      )}
                    </Marker>
                  );
                })
              }
            </MarkerClusterer>
          </GoogleMap>
        </div>
      </div>
    </div>
  );
};

export default SearchByLocation;
