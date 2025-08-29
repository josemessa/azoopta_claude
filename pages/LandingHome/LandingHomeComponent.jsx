import React, { useEffect, useMemo, useState } from "react";
import { Form, Card, Button, Pagination, Modal, Carousel } from "react-bootstrap";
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
  const [speciesOpts, setSpeciesOpts] = useState([]); // [{value:key,label:name}]
  const [breedOpts, setBreedOpts] = useState([]);     // depende de species
  const [sizeOpts, setSizeOpts] = useState([]);       // globales
  const [ageCatOpts, setAgeCatOpts] = useState([]);   // depende de species+global
  const lang = useSelector((state) => state.language.lang);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Filtros
  const [filtros, setFiltros] = useState({
    species: "",       // ← usamos clave de species ("dog","cat",...)
    breed: "",         // slug
    size: "",          // slug
    ageCategory: "",   // slug de ageCategory
  });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  const selectedAssociation = location.state?.association || null;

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
          fetchJSON(`${API}/animals?mode=summary`),
        ]);

        // species puede venir como array o {data:[]}
        const _species = Array.isArray(sp) ? sp : (sp.data || []);
        setSpeciesOpts(_species.map(s => ({ value: s.key, label: s.name_es || s.key })));

        const _sizes = Array.isArray(sz) ? sz : (sz.data || []);
        setSizeOpts(_sizes.map(s => ({ value: s.slug, label: s.name_es || s.slug })));

        // animales del backend
        const _animals = Array.isArray(an) ? an : (an.data || []);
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

  // Cargar dependientes de species: breeds y age-categories (incluye globales)
  useEffect(() => {
    (async () => {
      try {
        if (!filtros.species) {
          setBreedOpts([]);
          setAgeCatOpts([]);
          return;
        }
        const [br, ag] = await Promise.all([
          fetchJSON(`${API}/breeds?species=${encodeURIComponent(filtros.species)}&active=true`),
          fetchJSON(`${API}/ages?species=${encodeURIComponent(filtros.species)}&active=true&includeGlobal=true`),
        ]);

        const _breeds = Array.isArray(br) ? br : (br.data || []);
        setBreedOpts(_breeds.map(b => ({ value: b.slug, label: b.name_es || b.slug })));

        const _ages = Array.isArray(ag) ? ag : (ag.data || []);
        // ordenar por rango
        _ages.sort((a, b) => {
          const A = a.min_years ?? -Infinity;
          const B = b.min_years ?? -Infinity;
          if (A !== B) return A - B;
          const Am = a.max_years ?? Infinity;
          const Bm = b.max_years ?? Infinity;
          return Am - Bm;
        });
        setAgeCatOpts(_ages.map(a => ({
          value: a.slug,
          label: a.name_es || a.slug,
          min: a.min_years,
          max: a.max_years,
        })));
      } catch (e) {
        console.error(e);
        setBreedOpts([]);
        setAgeCatOpts([]);
      }
    })();
    // reset dependientes al cambiar species
  }, [filtros.species]);

  // Handler filtros
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros(prev => {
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
  const matchAgeCategory = (animalAge, selectedSlug) => {
    if (!selectedSlug) return true;
    const cat = ageCatOpts.find(a => a.value === selectedSlug);
    if (!cat) return true;
    const minOk = cat.min == null ? true : animalAge >= cat.min;
    const maxOk = cat.max == null ? true : animalAge <= cat.max;
    return minOk && maxOk;
  };

  // Filtrado
  const animalesFiltrados = useMemo(() => {
    const base = selectedAssociation
      ? animals.filter(a => a.shelter?.name === selectedAssociation || a.shelter_id?.name === selectedAssociation) // por si algún día pobláis
      : animals;

    return base.filter(animal => {
      // Campos del modelo: species (string), breed (slug), size (slug), age (number)
      const okSpecies = !filtros.species || animal.species === filtros.species;
      const okBreed = !filtros.breed || (animal.breed || "") === filtros.breed;
      const okSize = !filtros.size || (animal.size || "") === filtros.size;
      const okAge = matchAgeCategory(Number(animal.age || 0), filtros.ageCategory);
      return okSpecies && okBreed && okSize && okAge;
    });
  }, [animals, filtros, ageCatOpts, selectedAssociation]);

  // Paginación
  const totalPages = Math.ceil(animalesFiltrados.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = animalesFiltrados.slice(startIndex, startIndex + itemsPerPage);

  // Favoritos
  const toggleFavorite = (id) => {
    setFavoritePets((fav) =>
      fav.includes(id) ? fav.filter(x => x !== id) : [...fav, id]
    );
  };

  // Construir URL de imagen (filename -> URL pública)
  const firstImageUrl = (animal) => {
    const first = animal.images?.[0];
    if (!first) return "https://via.placeholder.com/600x400?text=A+Z+O+O+P+T+A";
    // Si ya es URL absoluta, úsala; si es filename, compón
    if (/^https?:\/\//i.test(first)) return first;
    return `${API}/uploads/animals/${first}`;
  };

  return (
    <>
      <SummaryStats />

      {selectedAssociation && (
        <div className="bg-warning bg-opacity-25 p-3 rounded mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h5 className="mb-0">
              {t("filters.showingFrom")}: <strong>{selectedAssociation}</strong>
            </h5>
            <small className="text-muted">
              {t("filters.totalFromShelter", { count: animalesFiltrados.length })}
            </small>
          </div>

          <div className="ms-auto">
            <Link to="/" className="btn btn-sm btn-outline-primary">
              ⬅️ {t("filters.backToAll")}
            </Link>
          </div>
        </div>
      )}

      <div className="container-fluid">
        {/* Móvil: botón filtros */}
        <div className="row mt-3 d-lg-none">
          <div className="col-12">
            <button
              className="btn btn-outline-primary w-100"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#mobileFilters"
              aria-expanded="false"
              aria-controls="mobileFilters"
            >
              🔍 {t("filters.title")}
            </button>
          </div>
        </div>

        <div className="row min-vh-100">
          {/* Filtros */}
          <div className="col-12 col-lg-2 border-end bg-light order-1 order-lg-1">
            <div id="mobileFilters" className="collapse d-lg-block">
              <h5 className="mt-4">{t("filters.title")}</h5>

              {err && <div className="alert alert-danger">{err}</div>}

              <Form>
                {/* Species desde colección */}
                <Form.Group className="mb-3">
                  <Form.Label>{t("filters.type")}</Form.Label>
                  <Form.Select name="species" value={filtros.species} onChange={handleChange}>
                    <option value="">{t("filters.all")}</option>
                    {speciesOpts.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </Form.Select>
                </Form.Group>

                {/* Breed dependiente */}
                <Form.Group className="mb-3">
                  <Form.Label>{t("filters.breed")}</Form.Label>
                  <Form.Select
                    name="breed"
                    value={filtros.breed}
                    onChange={handleChange}
                    disabled={!filtros.species}
                  >
                    <option value="">{t("filters.all")}</option>
                    {breedOpts.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </Form.Select>
                </Form.Group>

                {/* Size desde colección */}
                <Form.Group className="mb-3">
                  <Form.Label>{t("filters.size")}</Form.Label>
                  <Form.Select name="size" value={filtros.size} onChange={handleChange}>
                    <option value="">{t("filters.all")}</option>
                    {sizeOpts.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </Form.Select>
                </Form.Group>

                {/* AgeCategory desde colección (depende de species + global) */}
                <Form.Group className="mb-3">
                  <Form.Label>{t("filters.age")}</Form.Label>
                  <Form.Select
                    name="ageCategory"
                    value={filtros.ageCategory}
                    onChange={handleChange}
                    disabled={!filtros.species}
                  >
                    <option value="">{t("filters.all")}</option>
                    {ageCatOpts.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Link to="/search-location" className="btn btn-outline-dark w-100 mt-3">
                  🔍 {t("locationSearch.goTo")}
                </Link>
              </Form>
            </div>
          </div>

          {/* Resultados */}
          <div className="col-12 col-lg-10 order-1 order-lg-2">
            {loading ? (
              <div className="text-center py-5">{t("common.loading") || "Cargando..."}</div>
            ) : (
              <div className="row g-3 row-cols-2 row-cols-sm-2 row-cols-md-4 row-cols-lg-6 mt-4">
                {currentItems.length === 0 ? (
                  <p className="col">{t("filters.noResults")}</p>
                ) : (
                  currentItems.map((animal) => {
                    console.log(animal);
                    const id = animal._id || animal.id;
                    const isFavorite = favoritePets.includes(id);
                    return (
                      <div key={id} className="col">
                        <div className="h-100 shadow-sm">
                          <Card.Img
                            variant="top"
                            src={firstImageUrl(animal)}
                            style={{ height: "200px", objectFit: "cover", cursor: "pointer" }}
                            onClick={() => {
                              setSelectedPet(animal);
                              setCurrentImageIndex(0);
                              setShowModal(true);
                            }}
                          />
                          <Card.Body>
                            <Card.Title>{animal.name}</Card.Title>
                            <Card.Text>
                              <strong>{t("filters.breed")}:</strong> { lang =='es'? animal.breed_label.es : animal.breed_label.en  || "-"} <br />
                              <strong>{t("filters.size")}:</strong> {lang =='es'? animal.size_label.es : animal.size_label.en || "-"} <br />
                              <strong>{t("filters.age")}:</strong> {lang =='es'? animal.age_label.es : animal.age_label.en ?? "-"}
                            </Card.Text>
                            <div className="d-flex gap-2 mt-2">
                              <Button
                                variant="white"
                                onClick={() => toggleFavorite(id)}
                                title={t("filters.addto")}
                              >
                                {isFavorite ? <FaHeart size={20} color="red" /> : <FaRegHeart size={20} />}
                              </Button>

                              <Link
                                to={`/pet/${id}`}
                                state={{ pet: animal }}
                                className="btn btn-warning w-100"
                              >
                                {t("filters.viewMore")} {animal.name}
                              </Link>
                            </div>
                          </Card.Body>
                        </div>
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
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedPet?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel interval={3000} indicators={true} defaultActiveIndex={currentImageIndex}>
            {(selectedPet?.images || []).map((img, index) => {
              const url = /^https?:\/\//i.test(img) ? img : `${API}/uploads/animals/${img}`;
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
