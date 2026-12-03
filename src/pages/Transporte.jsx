import { FaShip } from "react-icons/fa";
import TourismGridPage from "../components/TourismGridPage";

export default function TransportePage() {
  return (
    <TourismGridPage
      moduleKey="cooperativas"
      detailType="transporte"
      title="Transporte"
      subtitle="Operadoras y rutas de transporte publicadas para visitantes."
      icon={FaShip}
      showImages={false}
    />
  );
}
