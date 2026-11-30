import "aos/dist/aos.css";
import Aos from "aos";
import { useEffect } from "react";
import ContactContent from "./ContactContent";

export default function ContactPage() {
  useEffect(() => {
    Aos.init({ duration: 900, once: true, easing: "ease-out-cubic" });
  }, []);

  return (
    <div>
      <ContactContent />
    </div>
  );
}
