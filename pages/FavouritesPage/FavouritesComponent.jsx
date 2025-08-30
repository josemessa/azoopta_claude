import React, { useState, useEffect } from "react";
import { Card, Button, Modal, Carousel, Pagination, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { FaHeart } from "react-icons/fa";

const API = "http://localhost:3001";

const fetchJSON = async (url, opts = {}) => {
  const res = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) throw new Error(await res.text() || `HTTP ${res.status}`);
  return res.json();
};

const FavoritePets = () => {
  const { t } = useTranslation();
  const [favoriteIds, setFavoriteIds] = useState([]);      // <- IDs desde backend
  const [animals, setAnimals] = useState([]);              // <- objetos animal
  const [selectedPet, setSelectedPet] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const itemsPerPage = 18;

  // 1) Cargar IDs favoritos del backend
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const res = await fetchJSON(`${API}/favorites`);
        // backend responde { data: [ids...] }
        const ids = Array.isArray(res?.data) ? res.data.map(String) : [];
        setFavoriteIds(ids);

        // 2) Traer los animales por id (one-by-one con Promise.all)
        const pets = await Promise.all(
          ids.map(async (id) => {
            try {
              const a = await fetchJSON(`${API}/animals/${id}`);
              return a;
            } catch {
              return null;
            }
          })
        );
        setAnimals(pets.filter(Boolean));
      } catch (e) {
        console.error("Error loading favorites:", e);
        setErr(t("favorites.loadError") || "No se pudieron cargar tus favoritos.");
      } finally {
        setLoading(false);
      }
    })();
  }, [t]);

  // 3) Quitar de favoritos (backend + UI)
  const handleRemoveFavorite = async (animalId) => {
    try {
      await fetchJSON(`${API}/favorites/${animalId}`, { method: "DELETE" });
      // Optimista: actualizamos lista local
      setFavoriteIds((prev) => prev.filter((id) => id !== String(animalId)));
      setAnimals((prev) => prev.filter((a) => String(a._id || a.id) !== String(animalId)));
    } catch (e) {
      console.error("Error removing favorite:", e);
      // opcional: mostrar toast/alert
    }
  };

  const totalPages = Math.ceil(animals.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = animals.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="container mt-4">
      <h3 className="mb-4">{t("favorites.title")}</h3>

      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <Spinner animation="border" role="status" variant="primary" />
        </div>
      ) : err ? (
        <div className="alert alert-danger">{err}</div>
      ) : animals.length === 0 ? (
        <p className="text-muted">{t("favorites.noFavorites") || "Aún no tienes favoritos."}</p>
      ) : (
        <>
          <div className="row">
            {currentItems.map((animal) => {
              const id = String(animal._id || animal.id);
              const firstImg = Array.isArray(animal.images) && animal.images.length
                ? (/^https?:\/\//i.test(animal.images[0]) ? animal.images[0] : `${API}/uploads/animals/${animal.images[0]}`)
                : "https://via.placeholder.com/600x400?text=A+Z+O+O+P+T+A";
              return (
                <div key={id} className="col-6 col-md-4 col-lg-2 mb-4">
                  <div className="h-100 shadow-sm">
                    <Card.Img
                      variant="top"
                      src={firstImg}
                      style={{ height: "200px", objectFit: "cover", cursor: "pointer" }}
                      onClick={() => {
                        setSelectedPet(animal);
                        setCurrentImageIndex(0);
                        setShowModal(true);
                      }}
                    />
                    <Card.Body>
                      <Card.Title className="fs-6 mb-1">{animal.name}</Card.Title>
                      <Card.Text className="mb-2">
                        <strong>{t("filters.breed")}:</strong> {animal?.breed_id?.name_en || animal?.breed_id?.name_es || "-"} <br />
                        <strong>{t("filters.size")}:</strong> {animal?.size_id?.name_en || animal?.size_id?.name_es || "-"} <br />
                        <strong>{t("filters.age")}:</strong> {animal?.age ?? "-"}
                      </Card.Text>
                      <div className="d-flex gap-2 mt-2">
                        <Button
                          variant="white"
                          onClick={() => handleRemoveFavorite(id)}
                          title={t("favorites.remove")}
                          className="border"
                        >
                          <FaHeart size={20} color="red" />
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
            })}
          </div>

          {totalPages > 1 && (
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
        </>
      )}

      {/* Modal de imágenes */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedPet?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel interval={3000} indicators defaultActiveIndex={currentImageIndex}>
            {(selectedPet?.images || []).map((img, idx) => {
              const url = /^https?:\/\//i.test(img) ? img : `${API}/uploads/animals/${img}`;
              return (
                <Carousel.Item key={idx}>
                  <img
                    src={url}
                    className="d-block w-100"
                    style={{ height: "500px", objectFit: "cover" }}
                    alt={`Imagen ${idx + 1}`}
                  />
                </Carousel.Item>
              );
            })}
          </Carousel>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default FavoritePets;
