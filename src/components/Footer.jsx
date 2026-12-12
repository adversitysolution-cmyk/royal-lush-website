import { Link } from "react-router-dom";
import { HiOutlineEnvelope, HiOutlinePhone, HiOutlineMapPin } from "react-icons/hi2";
import { FaFacebookF, FaInstagram, FaXTwitter, FaLinkedinIn } from "react-icons/fa6";

const marqueeItems = [
  "THE ART OF LIVING BEAUTIFULLY",
  "YOUR PRIVATE RETREAT",
  "WHERE LUXURY MEETS TIMELESS ELEGANCE",
];

export default function Footer() {
  const line = [...marqueeItems, ...marqueeItems];
  return (
    <footer className="bg-brand-dark pt-16 text-white/80">
      <div className="overflow-hidden border-b border-white/10 pb-10">
        <div className="flex w-max animate-marquee-reverse gap-10 whitespace-nowrap">
          {line.map((item, i) => (
            <span key={i} className="font-heading text-lg text-white/40 sm:text-xl">
              {item} <span className="mx-4 text-brand-gold">•</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div>
          <img src="/images/cropped-rls.png" alt="The Royal Lush" className="h-14 w-auto" />
          <p className="mt-5 text-sm leading-relaxed">
            Welcome to The Royal Lush, where every stay is designed to be more than a
            getaway — it is an experience of comfort, warmth and timeless elegance.
          </p>
          <h4 className="mt-6 font-heading text-base text-white">Follow Us On</h4>
          <div className="mt-3 flex gap-3">
            {[FaFacebookF, FaInstagram, FaXTwitter, FaLinkedinIn].map((Icon, i) => (
              <a
                key={i}
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-brand-gold hover:text-brand-dark"
              >
                <Icon size={14} />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-heading text-lg text-white">Quick Links</h4>
          <ul className="mt-5 flex flex-col gap-3 text-sm">
            <li><Link to="/about" className="hover:text-brand-gold">About Us</Link></li>
            <li><Link to="/about" className="hover:text-brand-gold">Why Choose Us</Link></li>
            <li><Link to="/about" className="hover:text-brand-gold">FAQ Questions</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading text-lg text-white">Company</h4>
          <ul className="mt-5 flex flex-col gap-3 text-sm">
            <li><Link to="/contact" className="hover:text-brand-gold">Get In Touch</Link></li>
            <li><a href="#" className="hover:text-brand-gold">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-brand-gold">Terms &amp; Conditions</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading text-lg text-white">Contact Info</h4>
          <ul className="mt-5 flex flex-col gap-4 text-sm">
            <li className="flex items-center gap-3">
              <HiOutlinePhone className="text-brand-gold" /> +91 91539 89089
            </li>
            <li className="flex items-center gap-3">
              <HiOutlineEnvelope className="text-brand-gold" /> royallushresort@gmail.com
            </li>
            <li className="flex items-start gap-3">
              <HiOutlineMapPin className="mt-0.5 text-brand-gold" />
              Industrial Area, Patratu, Jharkhand - 829119
            </li>
          </ul>
          <p className="mt-5 text-xs">
            We Are Available: <span className="font-semibold text-white">24×7</span>
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-6 text-center text-xs text-white/50">
        Copyright © {new Date().getFullYear()} The Royal Lush. All Rights Reserved.
      </div>
    </footer>
  );
}
