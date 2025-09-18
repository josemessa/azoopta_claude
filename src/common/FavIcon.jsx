import { Heart, HeartFill } from "react-bootstrap-icons";
const FavIcon = ({ filled = false, size = 20 }) =>
  filled ? <HeartFill color="#e53935" size={size} /> : <Heart color="#222" size={size} />;
export default FavIcon;