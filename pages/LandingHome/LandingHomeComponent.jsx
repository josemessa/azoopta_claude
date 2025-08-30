import React, { useEffect, useMemo, useState } from "react";
import {
  Form,
  Card,
  Button,
  Pagination,
  Modal,
  Carousel,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import SummaryStats from "../../components/SummaryStats/SummaryStatsComponent";
import { Link, useLocation } from "react-router-dom";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { useSelector } from "react-redux";

const API = "http://localhost:3001";

const fetchJSON = async (url) => {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
  });
  if (!res.ok) throw new Error(`Error fetch: ${url}`);
  return res.json();
};

const LandingHome = () => {
  const { t } = useTranslation();
  const location = useLocation();

  // UI state
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPet, setSelectedPet] = useState(null);
  const [favoritePets, setFavoritePets] = useState(() => {
    const stored = localStorage.getItem("favoritePets");
    return stored ? JSON.parse(stored) : [];
  });

  // Data
  const [animals, setAnimals] = useState([]);
  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);
  const [ageCatOpts, setAgeCatOpts] = useState([]);
  const lang = useSelector((state) => state.language.lang);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Filtros (trabajamos con IDs)
  const [filtros, setFiltros] = useState({
    species: "", // species_id
    breed: "", // breed_id
    size: "", // size_id
    ageCategory: "", // age_category_id
  });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  const selectedAssociation = location.state?.association || null;
  // 👉 helpers arriba del componente o dentro (antes de usarlos)
  const fmtYears = (n, lang = "es") => {
    if (n == null) return "";
    const v = Number(n);
    if (lang === "en") return v === 1 ? `${v} year` : `${v} years`;
    return v === 1 ? `${v} año` : `${v} años`;
  };
  const cap1 = (s, locale = "es-ES") => {
    if (!s) return "";
    const str = String(s).trim();
    return str.charAt(0).toLocaleUpperCase(locale) + str.slice(1);
  };

  const ageLabelWithRange = (ageCat, lang = "es") => {
    const name =
      lang === "en" ? ageCat.name_en || ageCat.name_es : ageCat.name_es;
    const { min_years: min, max_years: max } = ageCat;

    let range = "";
    if (min != null && max != null) {
      range = `${fmtYears(min, lang)} – ${fmtYears(max, lang)}`;
    } else if (min != null && max == null) {
      // ≥ min
      range =
        lang === "en" ? `≥ ${fmtYears(min, lang)}` : `≥ ${fmtYears(min, lang)}`;
    } else if (min == null && max != null) {
      // ≤ max
      range =
        lang === "en" ? `≤ ${fmtYears(max, lang)}` : `≤ ${fmtYears(max, lang)}`;
    } // si ambos nulos, sin rango

    return range ? `${name} (${range})` : name;
  };

  // Persistir favoritos
  useEffect(() => {
    localStorage.setItem("favoritePets", JSON.stringify(favoritePets));
  }, [favoritePets]);

  // Cargar catálogos base (species, sizes) + animales
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [sp, sz, an] = await Promise.all([
          fetchJSON(`${API}/species?active=true`),
          fetchJSON(`${API}/sizes?active=true`),
          fetchJSON(`${API}/animals`), // ya devuelve populate
        ]);

        const _species = Array.isArray(sp) ? sp : sp.data || [];
        setSpeciesOpts(
          _species.map((s) => ({ value: s._id, label: s.name_es }))
        );

        const _sizes = Array.isArray(sz) ? sz : sz.data || [];
        setSizeOpts(_sizes.map((s) => ({ value: s._id, label: s.name_es })));

        const _animals = Array.isArray(an) ? an : an.data || [];
        setAnimals(_animals);
        setErr("");
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar los datos");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        // Siempre resolvemos EDADES; breeds solo si hay species seleccionada
        const agesURL = filtros.species
          ? `${API}/ages?species_id=${encodeURIComponent(
              filtros.species
            )}&active=true`
          : `${API}/ages?active=true&scope=global`; // <-- ajusta a tu API: puede ser solo `?active=true` si ya devuelve globales por defecto

        const promises = [fetchJSON(agesURL)];
        if (filtros.species) {
          promises.push(
            fetchJSON(
              `${API}/breeds?species_id=${encodeURIComponent(
                filtros.species
              )}&active=true`
            )
          );
        }

        const [ag, br] = await Promise.all(promises);

        // breeds
        if (filtros.species) {
          const _breeds = Array.isArray(br) ? br : br?.data || [];
          setBreedOpts(
            _breeds.map((b) => ({ value: b._id, label: b.name_es }))
          );
        } else {
          setBreedOpts([]);
        }

        // ages
        const _ages = Array.isArray(ag) ? ag : ag?.data || [];
        _ages.sort((a, b) => {
          const A = a.min_years ?? -Infinity;
          const B = b.min_years ?? -Infinity;
          if (A !== B) return A - B;
          const Am = a.max_years ?? Infinity;
          const Bm = b.max_years ?? Infinity;
          return Am - Bm;
        });

        const nextAgeOpts = _ages.map((a) => ({
          value: a._id,
          label: ageLabelWithRange(a, lang),
          min: a.min_years,
          max: a.max_years,
        }));

        setAgeCatOpts(nextAgeOpts);

        // Si la edad seleccionada ya no existe en el nuevo set, limpiarla
        setFiltros((prev) => {
          if (!prev.ageCategory) return prev;
          const exists = nextAgeOpts.some((x) => x.value === prev.ageCategory);
          return exists ? prev : { ...prev, ageCategory: "" };
        });
      } catch (e) {
        console.error(e);
        setBreedOpts([]);
        setAgeCatOpts([]);
      }
    })();
  }, [filtros.species, lang]);

  // Handler filtros
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "species") {
        next.breed = "";
        next.ageCategory = "";
      }
      return next;
    });
    setCurrentPage(1);
  };

  // Helper: determina si un animal cae en la categoría seleccionada
  const matchAgeCategory = (animalAge, selectedId) => {
    if (!selectedId) return true;
    const cat = ageCatOpts.find((a) => a.value === selectedId);
    if (!cat) return true;
    const minOk = cat.min == null ? true : animalAge >= cat.min;
    const maxOk = cat.max == null ? true : animalAge <= cat.max;
    return minOk && maxOk;
  };

  // Filtrado
  const animalesFiltrados = useMemo(() => {
    const base = selectedAssociation
      ? animals.filter((a) => a.shelter_id?._id === selectedAssociation)
      : animals;

    return base.filter((animal) => {
      const okSpecies =
        !filtros.species ||
        String(animal.species_id?._id) === String(filtros.species);

      const okBreed = !filtros.breed || animal.breed_id?._id === filtros.breed;
      const okSize = !filtros.size || animal.size_id?._id === filtros.size;
      const okAge = matchAgeCategory(
        Number(animal.age || 0),
        filtros.ageCategory
      );
      return okSpecies && okBreed && okSize && okAge;
    });
  }, [animals, filtros, ageCatOpts, selectedAssociation]);

  // Paginación
  const totalPages = Math.ceil(animalesFiltrados.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = animalesFiltrados.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Favoritos
  const toggleFavorite = (id) => {
    setFavoritePets((fav) =>
      fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id]
    );
  };

  // Construir URL de imagen
  const firstImageUrl = (animal) => {
    const first = animal.images?.[0];
    if (!first) return "https://via.placeholder.com/600x400?text=A+Z+O+O+P+T+A";
    if (/^https?:\/\//i.test(first)) return first;
    return `${API}/uploads/animals/${first}`;
  };

  return (
    <>
      <SummaryStats />

      <div className="container-fluid">
        <div className="row min-vh-100">
          {/* Filtros */}
          <div className="col-12 col-lg-2 border-end bg-light">
            <h5 className="mt-4">{t("filters.title")}</h5>
            {err && <div className="alert alert-danger">{err}</div>}

            <Form>
              {/* Species */}
              <Form.Group className="mb-3">
                <Form.Label>{t("filters.type")}</Form.Label>
                <Form.Select
                  name="species"
                  value={filtros.species}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  {speciesOpts.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              {/* Breed */}
              <Form.Group className="mb-3">
                <Form.Label>{t("filters.breed")}</Form.Label>
                <Form.Select
                  name="breed"
                  value={filtros.breed}
                  onChange={handleChange}
                  disabled={!filtros.species}
                >
                  <option value="">{t("filters.all")}</option>
                  {breedOpts.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              {/* Size */}
              <Form.Group className="mb-3">
                <Form.Label>{t("filters.size")}</Form.Label>
                <Form.Select
                  name="size"
                  value={filtros.size}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  {sizeOpts.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              {/* Age category */}
              <Form.Group className="mb-3">
                <Form.Label>{t("filters.age")}</Form.Label>
                <Form.Select
                  name="ageCategory"
                  value={filtros.ageCategory}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  {ageCatOpts.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Form>
          </div>

          {/* Resultados */}
          <div className="col-12 col-lg-10">
            {loading ? (
              <div className="text-center py-5">{t("common.loading")}</div>
            ) : (
              <div className="row g-3 mt-4">
                {currentItems.length === 0 ? (
                  <p className="col">{t("filters.noResults")}</p>
                ) : (
                  currentItems.map((animal) => {
                    const id = animal._id || animal.id;
                    const isFavorite = favoritePets.includes(id);
                    return (
                      <div
                        key={id}
                        className="col-6 col-md-4 col-lg-2 px-1 mb-2"
                      >
                        <Card className="h-100 shadow-sm p-0">
                          {/* Contenedor de imagen con overlay */}
                          <div
                            className="position-relative"
                            style={{ cursor: "pointer" }}
                            onClick={() => {
                              setSelectedPet(animal);
                              setCurrentImageIndex(0);
                              setShowModal(true);
                            }}
                          >
                            <Card.Img
                              variant="top"
                              src={firstImageUrl(animal)}
                              style={{ height: "200px", objectFit: "cover" }}
                            />

                            {/* Botón favorito overlay */}
                            <button
                              type="button"
                              className="position-absolute bottom-0 end-0 m-2 shadow-sm rounded-circle d-flex align-items-center justify-content-center border-0 bg-white"
                              style={{
                                width: 36,
                                height: 36,
                                padding: 0,
                                lineHeight: 1,
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(id);
                              }}
                              aria-label={
                                isFavorite
                                  ? t("filters.removeFav")
                                  : t("filters.addto")
                              }
                            >
                              {isFavorite ? (
                                <FaHeart
                                  size={18}
                                  color="red"
                                  style={{ display: "block" }}
                                />
                              ) : (
                                <FaRegHeart
                                  size={18}
                                  style={{ display: "block" }}
                                />
                              )}
                            </button>
                          </div>

                          <Card.Body className="p-2">
                            <Card.Title className="fs-6">
                              {cap1(
                                animal.name,
                                lang === "en" ? "en-US" : "es-ES"
                              )}
                            </Card.Title>

                            <Card.Text className="mb-1">
                              <strong>{t("filters.breed")}:</strong>{" "}
                              {lang === "es"
                                ? animal.breed_id?.name_es
                                : animal.breed_id?.name_en || "-"}
                              <br />
                              <strong>{t("filters.size")}:</strong>{" "}
                              {lang === "es"
                                ? animal.size_id?.name_es
                                : animal.size_id?.name_en || "-"}
                              <br />
                              <strong>{t("filters.age")}:</strong>{" "}
                              {animal.age ?? "-"}
                            </Card.Text>
                            <Link
                              to={`/pet/${id}`}
                              state={{ pet: animal }}
                              className="btn btn-warning w-100 btn-sm"
                            >
                              {t("filters.viewMore")} {animal.name}
                            </Link>
                          </Card.Body>
                        </Card>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Paginación */}
            {!loading && totalPages > 1 && (
              <Pagination className="justify-content-center mt-4">
                {[...Array(totalPages)].map((_, index) => (
                  <Pagination.Item
                    key={index}
                    active={index + 1 === currentPage}
                    onClick={() => setCurrentPage(index + 1)}
                  >
                    {index + 1}
                  </Pagination.Item>
                ))}
              </Pagination>
            )}
          </div>
        </div>
      </div>

      {/* Modal imágenes */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {cap1(selectedPet?.name, lang === "en" ? "en-US" : "es-ES")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel
            interval={3000}
            indicators
            defaultActiveIndex={currentImageIndex}
          >
            {(selectedPet?.images || []).map((img, index) => {
              const url = /^https?:\/\//i.test(img)
                ? img
                : `${API}/uploads/animals/${img}`;
              return (
                <Carousel.Item key={index}>
                  <img
                    src={url}
                    className="d-block w-100"
                    style={{ height: "500px", objectFit: "cover" }}
                    alt={`Imagen ${index + 1}`}
                  />
                </Carousel.Item>
              );
            })}
          </Carousel>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default LandingHome;
