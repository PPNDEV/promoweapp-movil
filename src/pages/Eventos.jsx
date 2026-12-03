import { FaLandmark } from "react-icons/fa";
import TourismGridPage from "../components/TourismGridPage";

export default function EventosPage() {
  return (
    <TourismGridPage
      moduleKey="eventos"
      detailType="eventos"
      title="Cultura y eventos"
      subtitle="Agenda, manifestaciones culturales y patrimonio publicados."
      icon={FaLandmark}
    />
  );
}
