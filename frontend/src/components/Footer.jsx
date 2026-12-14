import { Link } from "react-router-dom";
import { HiOutlineEnvelope, HiOutlinePhone, HiOutlineMapPin } from "react-icons/hi2";
import { FaFacebookF, FaInstagram, FaXTwitter, FaLinkedinIn } from "react-icons/fa6";
import { PRIMARY_PHONE, CONTACT } from "../data/contact";

const bandItems = ["The Art of Living Beautifully", "Your Private Retreat", "Where Luxury Meets Timeless Elegance"];

const socials = [
  { icon: FaFacebookF, label: "Facebook" },
  { icon: FaInstagram, label: "Instagram" },
  { icon: FaXTwitter, label: "X (Twitter)" },
  { icon: FaLinkedinIn, label: "LinkedIn" },
];

const YEAR = new Date().getFullYear();

const linkClass = "text-lg leading-[30px] text-white/70 transition-colors hover:text-white";

export default function Footer() {
  const line = [...bandItems, ...bandItems];
  return (
    <footer className="bg-brand-green">
      {/* Scrolling band */}
      <div className="overflow-hidden bg-[#362618] pb-14 pt-10 wide:pb-[85px] wide:pt-[65px]" aria-hidden>
        <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap pr-10 [animation-duration:45s]">
          {line.map((item, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className="h-16 w-16 shrink-0 rounded-full bg-brand-green wide:h-[106px] wide:w-[106px]" />
              <span className="font-heading text-5xl uppercase leading-none text-white/30 wide:text-[88px]">{item}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1320px] gap-12 px-4 py-14 sm:grid-cols-2 sm:px-6 wide:grid-cols-[415px_1fr] wide:gap-0 wide:px-[15px] wide:py-0">
        <div className="wide:border-r wide:border-white/10 wide:py-[49px] wide:pr-10">
          <Link to="/" aria-label="The Royal Lush home">
            <img src="/images/cropped-rls.png" alt="The Royal Lush" className="h-[150px] w-[150px] object-contain" />
          </Link>
          <p className="mt-7 max-w-[291px] text-lg leading-[30px] text-white/70">
            Welcome to Royal Lush, where every stay is designed to be more than a getaway—it is an experience of refined
            comfort, serene surroundings, and exceptional hospitality.
          </p>
          <h2 className="mt-12 font-heading text-xl leading-5 text-white">Follow Us On:</h2>
          <ul className="mt-4 flex gap-4">
            {socials.map(({ icon: Icon, label }) => (
              <li key={label}>
                <a
                  href="#"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center bg-white/10 text-white transition-colors hover:bg-white hover:text-brand-green"
                >
                  <Icon size={14} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-12 sm:grid-cols-2 wide:grid-cols-[282px_280px_1fr] wide:gap-0">
          <nav aria-labelledby="footer-quick" className="wide:pl-[62px] wide:pt-[55px]">
            <h2 id="footer-quick" className="font-heading text-2xl leading-[29px] text-white">
              Quick Links
            </h2>
            <ul className="mt-9 flex flex-col gap-[19px]">
              <li><Link to="/about" className={linkClass}>About Us</Link></li>
              <li><Link to="/about" className={linkClass}>Why Choose Us</Link></li>
              <li><Link to="/faq" className={linkClass}>FAQ Questions</Link></li>
            </ul>
            <h2 className="mt-[120px] hidden text-lg leading-[18px] text-white wide:block">We Are Available:</h2>
            <p className="mt-3 hidden text-lg text-white/70 wide:block">24×7</p>
          </nav>

          <nav aria-labelledby="footer-company" className="wide:pt-[55px]">
            <h2 id="footer-company" className="font-heading text-2xl leading-[29px] text-white">
              Company
            </h2>
            <ul className="mt-9 flex flex-col gap-[19px]">
              <li><Link to="/contact" className={linkClass}>Get In Touch</Link></li>
              <li><Link to="/privacy-policy" className={linkClass}>Privacy Policy</Link></li>
              <li><Link to="/terms-conditions" className={linkClass}>Terms &amp; Conditions</Link></li>
            </ul>
          </nav>

          <div className="wide:border-l wide:border-white/10 wide:pb-[46px] wide:pl-[60px] wide:pt-[54px]">
            <h2 className="font-heading text-2xl leading-[29px] text-white">Contact Info</h2>
            <ul className="mt-9 flex flex-col gap-[19px]">
              <li className="flex items-center gap-3">
                <HiOutlinePhone className="shrink-0 text-white" aria-hidden />
                <a href={`tel:${PRIMARY_PHONE.tel}`} className={linkClass}>{PRIMARY_PHONE.display}</a>
              </li>
              <li className="flex items-center gap-3">
                <HiOutlineEnvelope className="shrink-0 text-white" aria-hidden />
                <a href={`mailto:${CONTACT.email}`} className={linkClass}>{CONTACT.email}</a>
              </li>
              <li className="flex items-start gap-3">
                <HiOutlineMapPin className="mt-1.5 shrink-0 text-white" aria-hidden />
                <span className="text-lg leading-[30px] text-white/70">{CONTACT.address}</span>
              </li>
            </ul>
            <div className="mt-8 wide:hidden">
              <h2 className="text-lg text-white">We Are Available:</h2>
              <p className="mt-1 text-lg text-white/70">24×7</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#362618]">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-4 py-6 text-center sm:px-6 md:flex-row md:text-left wide:px-[15px]">
          <p className="text-lg text-white/70">
            Copyright © {YEAR} The Royal Lush. All Rights Reserved.
          </p>
          <ul className="flex items-center gap-3 text-lg">
            <li><Link to="/terms-conditions" className="text-white/70 hover:text-white">Terms of Use</Link></li>
            <li aria-hidden className="text-white/70">•</li>
            <li><Link to="/privacy-policy" className="text-white/70 hover:text-white">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
