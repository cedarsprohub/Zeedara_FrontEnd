import { NavLink } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import AccountDropdown from "./AccountDropdown";
import CategoriesDropdown from "./CategoriesDropdown";
import MobileNav from "./MobileNav";
import SearchBar from "./SearchBar";
import zeedaraLogo from "../../assets/navbar/zeedara_logo.png";
import instagramIcon from "../../assets/navbar/instagram_icon.svg";
import youtubeIcon from "../../assets/navbar/youtube_icon.svg";
import facebookIcon from "../../assets/navbar/facebook_icon.svg";
import twitterIcon from "../../assets/navbar/twitter_icon.svg";
import CartDrawer from "./CartDrawer";
import { useCart } from "../../context/CartContext.js";

// Every path here must resolve to a route. `/new-arrivals` and `/request-a-quote`
// had none, so the catch-all quietly sent them home — a nav link that looks
// working to a visitor and reads as a broken link to a crawler. They now point at
// the pages that actually serve those intents (redirects from the old paths are
// kept in the router for anything already linking to them).
const navLinks = [
  { name: "HOME", path: "/" },
  { name: "CATEGORIES", path: "/categories", hasDropdown: true },
  { name: "NEW ARRIVALS", path: "/products?sort=newest" },
  { name: "SKINCARE CLINIC", path: "/skincare-clinic" },
  // { name: "CONSULTATION", path: "/consultation" },
  { name: "CUSTOM WIG", path: "/custom-wig" },
  { name: "REQUEST A QUOTE", path: "/request-a-quote" },
];

const socialIcons = [
  {
    name: "Instagram",
    url: "https://www.instagram.com/zeedara",
    path: instagramIcon,
  },
  {
    name: "Youtube",
    url: "https://www.youtube.com/zeedara",
    path: youtubeIcon,
  },
  {
    name: "Facebook",
    url: "https://www.facebook.com/zeedara",
    path: facebookIcon,
  },
  {
    name: "Twitter",
    url: "https://www.twitter.com/zeedara",
    path: twitterIcon,
  },
];

const sidePadding = "px-[clamp(1rem,2.5vw,3rem)]";

function Navbar() {
  // Drawer state comes from the cart context so an "add to cart" anywhere on the
  // page can open it.
  const { itemCount, isDrawerOpen, openDrawer, closeDrawer } = useCart();

  return (
    <header className="navbar">
      {/* Top bar */}
      <div className={`navbar-banner bg-black py-1 ${sidePadding}`}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Left: socials + call */}
          <div className="nav-contact-left hidden lg:flex items-center gap-4">
            <div className="socials flex items-center gap-[10px]">
              <span className="text-white text-[10px] font-semibold whitespace-nowrap">
                Follow Us :
              </span>
              <div className="social-icons flex items-center gap-[2px]">
                {socialIcons.map(({ name, url, path }) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    className="p-[5px] transition-opacity hover:opacity-70"
                  >
                    <img src={path} alt={name} className="size-4" />
                  </a>
                ))}
              </div>
            </div>
            <span className="h-4 w-px bg-[#e3caa1]" />
            <span className="text-white font-semibold text-[10px] whitespace-nowrap">
              CALL: 090123455869 FOR INQUIRIES
            </span>
          </div>

          {/* Center: promo */}
          <div className="nav-contact-center col-start-2 flex items-center justify-center text-center text-[10px] font-semibold text-white">
            <p>
              Members Save <span className="text-(--primary-color)">10%</span>{" "}
              Today — SIGN UP ON{" "}
              <span className="text-(--primary-color)">ZEEDARA</span>
            </p>
          </div>

          {/* Right: hours */}
          <div className="nav-contact-right hidden lg:flex items-center justify-end text-white font-semibold text-[10px] whitespace-nowrap">
            OPEN: MON - SAT: 8:00AM - 6:00PM
          </div>
        </div>
      </div>

      {/* Main nav */}
      <div className={`navbar-main relative bg-white py-4 ${sidePadding}`}>
        <div className="navbar-main-inner mx-auto max-w-[1920px]">
          <div className="head flex flex-wrap items-center gap-4 lg:gap-8">
            <NavLink to="/" className="navbar-logo shrink-0">
              <img
                src={zeedaraLogo}
                alt="Zeedara Logo"
                className="h-[18px] lg:h-[36px] w-auto"
              />
            </NavLink>

            <SearchBar />

            <div className="account flex items-center gap-1 lg:gap-4 ml-auto lg:ml-0">
              <AccountDropdown />

              <button
                type="button"
                aria-label={`Shopping cart (${itemCount} ${
                  itemCount === 1 ? "item" : "items"
                })`}
                onClick={openDrawer}
                className="shopping_cart flex items-center gap-1 p-2 cursor-pointer"
              >
                <ShoppingCart className="size-[22px] text-black" />
                {/* The server's own tally — no client-side counting. */}
                {itemCount > 0 && (
                  <span className="min-w-[19px] rounded-[10px] bg-[#ca9949] px-1 py-px text-center text-[10px] font-semibold text-white leading-[1.4]">
                    {itemCount}
                  </span>
                )}
              </button>

              <MobileNav navLinks={navLinks} logo={zeedaraLogo} />
              {/* Cart Drawer Instance injection wrapper layer passing states */}
              <CartDrawer isOpen={isDrawerOpen} onClose={closeDrawer} />
            </div>
          </div>

          <div className="foot w-full hidden lg:flex justify-center pt-2">
            <nav
              aria-label="Primary"
              className="navbar-links flex flex-wrap items-center justify-center gap-2"
            >
              {navLinks.map((link) =>
                link.hasDropdown ? (
                  <CategoriesDropdown key={link.name} link={link} />
                ) : (
                  <NavLink
                    key={link.name}
                    to={link.path}
                    end={link.path === "/"}
                    className={({ isActive }) =>
                      `relative flex items-center gap-1.5 px-2 py-3 text-[12px] font-medium whitespace-nowrap transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-(--primary-color) after:transition-[transform,opacity] after:duration-300 after:ease-out hover:text-(--primary-color) hover:after:scale-x-100 hover:after:opacity-30 ${
                        isActive
                          ? "text-(--primary-color) after:scale-x-100"
                          : "text-[#667085] after:scale-x-0 after:opacity-100"
                      }`
                    }
                  >
                    {link.name}
                  </NavLink>
                ),
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
