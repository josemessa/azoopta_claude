import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { Form, Spinner } from "react-bootstrap";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import customMarkerIcon from "../../src/assets/marker.png";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const iconoPersonalizado = L.icon({
  iconUrl: customMarkerIcon,
  iconSize: [35, 40],
  iconAnchor: [15, 40],
  popupAnchor: [0, -40],
});

const API = "http://localhost:3001";

// GeoJSON -> [lat,lng]
const getLatLng = (e) => {
  const loc = e?.location;
  if (loc?.type === "Point" && Array.isArray(loc.coordinates)) {
    const [lng, lat] = loc.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
};

const MapaControlador = ({ centro, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(centro, zoom);
  }, [centro, zoom, map]);
  return null;
};

const SearchByLocation = () => {
  const { t } = useTranslation();

  const [provincia, setProvincia] = useState("");
  const [municipio, setMunicipio] = useState("");

  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [posicion, setPosicion] = useState([40.4168, -3.7038]); // Madrid
  const [zoom, setZoom] = useState(6);
  const popupRefs = useRef([]);

  // 1) Cargar entities reales
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr("");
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

  // 2) Provincias y municipios desde los datos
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

  // 3) Filtrado por selección
  const entidadesFiltradas = useMemo(() => {
    if (!provincia) return [];
    const enProvincia = entities.filter(
      (e) => (e.province || "").trim() === provincia
    );
    if (!municipio || municipio === "__toda__") return enProvincia;
    return enProvincia.filter((e) => (e.city || "").trim() === municipio);
  }, [entities, provincia, municipio]);

  // 4) Centro del mapa según filtro
  useEffect(() => {
    if (!provincia) {
      setPosicion([40.4168, -3.7038]);
      setZoom(6);
      return;
    }
    const cand = entidadesFiltradas.find((e) => getLatLng(e));
    const coords = cand ? getLatLng(cand) : null;
    if (coords) {
      setPosicion(coords);
      setZoom(municipio && municipio !== "__toda__" ? 12 : 9);
    } else {
      setPosicion([40.4168, -3.7038]);
      setZoom(6);
    }
  }, [provincia, municipio, entidadesFiltradas]);

  const handleProvinciaChange = (e) => {
    setProvincia(e.target.value);
    setMunicipio("");
  };

  const handleMunicipioChange = (e) => {
    setMunicipio(e.target.value);
  };

  const centrarEnAsociacion = (coords, index) => {
    setPosicion(coords);
    setZoom(14);
    setTimeout(() => popupRefs.current[index]?.openPopup(), 250);
  };

  return (
    <div className="container-fluid mt-4 ">
      <div className="row mb-5 " style={{ minHeight: "80vh" }}>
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

          <div className="mt-3">
            <h6>
              {provincia
                ? municipio === "__toda__"
                  ? t("locationSearch.inProvince", { provincia })
                  : municipio
                  ? t("locationSearch.inCity", { municipio })
                  : t("locationSearch.selectCity")
                : t("locationSearch.selectLocation")}
            </h6>

            <div style={{ maxHeight: "400px", overflowY: "auto" }}>
              {loading ? (
                <div className="d-flex align-items-center gap-2 text-muted">
                  <Spinner animation="border" size="sm" />
                  {t("common.loading") || "Cargando..."}
                </div>
              ) : err ? (
                <p className="text-danger">{err}</p>
              ) : entidadesFiltradas.length === 0 ? (
                <p>{t("locationSearch.noShelters")}</p>
              ) : (
                <ul className="list-group">
                  {entidadesFiltradas.map((e, index) => {
                    const coords = getLatLng(e);
                    return (
                      <li
                        key={e._id}
                        className={`list-group-item list-group-item-action ${
                          !coords ? "disabled" : ""
                        }`}
                        onClick={() =>
                          coords && centrarEnAsociacion(coords, index)
                        }
                        style={{ cursor: coords ? "pointer" : "not-allowed" }}
                        title={!coords ? "Sin coordenadas" : e.name}
                      >
                        <div className="fw-semibold">{e.name}</div>
                        <div className="small text-muted">
                          {e.full_address ||
                            `${e.street || ""} ${e.street_number || ""}`.trim()}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Mapa */}
        <div className="col-md-8 p-0 d-none d-md-block">
          <MapContainer
            center={posicion}
            zoom={zoom}
            style={{ height: "100%", width: "100%" }}
          >
            <MapaControlador centro={posicion} zoom={zoom} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {entidadesFiltradas.map((e, i) => {
              const coords = getLatLng(e);
              if (!coords) return null;
              return (
                <Marker
                  key={e._id}
                  position={coords}
                  ref={(el) => (popupRefs.current[i] = el)}
                  icon={iconoPersonalizado}
                >
                  <Popup>
                    <div className="text-center">
                      {/* Logo pequeño */}
                      {e.logo && (
                        <img
                          src={`${API}${e.logo}`} // Ajusta API si usas rutas relativas
                          alt={e.name}
                          className="mb-2  border"
                          style={{
                            
                            height: 50,
                            objectFit: "cover",
                            backgroundColor: "#fff",
                          }}
                        />
                      )}

                      {/* Nombre */}
                      <strong className="ms-3">{e.name}</strong>

                      {/* Dirección */}
                      {e.full_address ? (
                        <div className="small mt-1">{e.full_address}</div>
                      ) : null}
                      <br />

                      {/* Botón */}
                      <Link
                        to={`/shelter/${e.slug}`}
                        state={{ associationId: e._id }}
                        className="btn btn-sm btn-primary mt-2"
                      >
                        {t("locationSearch.seeShelter")}
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default SearchByLocation;
