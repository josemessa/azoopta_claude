import React, { useState, useEffect } from "react";
import { Card, Button, Modal, Carousel, Pagination } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { mockPets } from "../../src/mocks/animales-mock";
import { Link } from "react-router-dom";
import { FaHeart } from "react-icons/fa";

const FavoritePets = () => {
  const { t } = useTranslation();
  const [favoritePets, setFavoritePets] = useState([]);
  const [selectedPet, setSelectedPet] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 18;

  useEffect(() => {
    const storedFavorites = JSON.parse(localStorage.getItem("favoritePets")) || [];
    setFavoritePets(storedFavorites);
  }, []);

  const handleRemoveFavorite = (id) => {
    const updated = favoritePets.filter((favId) => favId !== id);
    setFavoritePets(updated);
    localStorage.setItem("favoritePets", JSON.stringify(updated));
  };

  const getAgeCategory = (age) => {
    if (age < 1) return "Cachorro";
    if (age < 5) return "Joven";
    return "Adulto";
  };

  const favoriteAnimals = mockPets.filter((pet) => favoritePets.includes(pet.id));
  const totalPages = Math.ceil(favoriteAnimals.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = favoriteAnimals.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="container mt-4">
      <h3 className="mb-4">{t("favorites.title")}</h3>

      {favoriteAnimals.length === 0 ? (
        <p>{t("favorites.noFavorites")}</p>
      ) : (
        <div className="row">
          {currentItems.map((animal) => (
            <div key={animal.id} className="col-md-2 mb-4">
              <div className="h-100 shadow-sm">
                <Card.Img
                  variant="top"
                  src={animal.images?.[0]}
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
                    <strong>{t("filters.breed")}:</strong> {animal.breed} <br />
                    <strong>{t("filters.size")}:</strong> {animal.size} <br />
                    <strong>{t("filters.age")}:</strong> {getAgeCategory(animal.age)}
                  </Card.Text>
                  <div className="d-flex gap-2 mt-2">
                    <Button
                      variant="white"
                      onClick={() => handleRemoveFavorite(animal.id)}
                      title={t("favorites.remove")}
                    >
                      <FaHeart size={20} color="red" />
                    </Button>
                    <Link
                      to={`/pet/${animal.id}`}
                      state={{ pet: animal }}
                      className="btn btn-warning w-100"
                    >
                      {t("filters.viewMore")} {animal.name}
                    </Link>
                  </div>
                </Card.Body>
              </div>
            </div>
          ))}
        </div>
      )}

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

      {/* Modal de imágenes */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedPet?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel interval={3000} indicators={true} defaultActiveIndex={currentImageIndex}>
            {selectedPet?.images?.map((url, index) => (
              <Carousel.Item key={index}>
                <img
                  src={url}
                  className="d-block w-100"
                  style={{ height: "500px", objectFit: "cover" }}
                  alt={`Imagen ${index + 1}`}
                />
              </Carousel.Item>
            ))}
          </Carousel>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default FavoritePets;
