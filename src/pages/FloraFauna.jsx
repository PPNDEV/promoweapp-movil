import { FaLeaf } from "react-icons/fa";
import TourismGridPage from "../components/TourismGridPage";

export default function FloraFaunaPage() {
  return (
    <TourismGridPage
      moduleKey="floraFauna"
      detailType="flora-fauna"
      title="Flora y fauna"
      subtitle="Especies y biodiversidad registradas en el contenido oficial."
      icon={FaLeaf}
    />
  );
}
