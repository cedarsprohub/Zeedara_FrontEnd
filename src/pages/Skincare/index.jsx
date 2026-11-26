import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { MessageCircle, ArrowRight, Clock } from "lucide-react";
import Faq from "../../components/faq";
import Seo from "../../components/shared/Seo";
import { faqSchema } from "../../utils/structuredData";
import { formatAmount } from "../../utils/formatCurrency";
import {
  durationLabel,
  useSkincareServices,
} from "../Account/Skincare/useSkincareServices";
import { NEW_ROUTE } from "../Account/Skincare/options";
import { useStoreFeatures } from "../../hooks/usePublicStoreSettings";

import zeedaraLogo from "../../assets/navbar/zeedara_logo.png";
import heroLeft from "../../assets/skincare/hero-left.png";
import heroRight from "../../assets/skincare/hero-right.png";
import coversImg from "../../assets/skincare/covers.png";
import understandImg from "../../assets/skincare/understand.png";
import cleansersImg from "../../assets/skincare/cleansers.png";
import tonersImg from "../../assets/skincare/toners.png";
import serumsImg from "../../assets/skincare/serums.png";
import allSkincareImg from "../../assets/skincare/all-skincare.png";

const SIDE = "px-[clamp(1rem,6.25vw,7.5rem)]";
const WHATSAPP_URL = "https://wa.me/2349012345869";

const COVERS = [
  {
    title: "Skin Type Assessment",
    desc: "Understand whether your skin is oily, dry, combination, sensitive, or acne-prone.",
  },
  {
    title: "Skin Concern Review",
    desc: "Discuss concerns like acne, dark spots, dullness, dryness, uneven tone, texture, or product reactions.",
  },
  {
    title: "Current Routine Check",
    desc: "Review the products you currently use and identify what may be helping or causing issues.",
  },
  {
    title: "Product Recommendations",
    desc: "Get suitable skincare product suggestions based on your skin needs and budget.",
  },
  {
    title: "Simple Routine Plan",
    desc: "Receive guidance on what to use, when to use it, and how to layer your products properly.",
  },
];

const PRODUCTS = [
  { label: "CLEANSERS", img: cleansersImg },
  { label: "TONERS", img: tonersImg },
  { label: "SERUMS", img: serumsImg },
  { label: "ALL SKIN CARE PRODUCTS", img: allSkincareImg, cta: true },
];

// The price answer comes from the live services list (see priceFaq).
const SKINCARE_FAQS = [
  {
    question: "What does the consultation include?",
    answer:
      "It includes a review of your skin concerns, current routine, skin type guidance, and product recommendations.",
  },
  {
    question: "Is this a treatment or facial service?",
    answer:
      "No. This is a skincare consultation service, not a facial treatment or medical procedure.",
  },
  {
    question: "Can I buy the recommended products from Zeedara?",
    answer:
      "Yes. After the consultation, you can shop recommended skincare products directly from Zeedara.",
  },
  {
    question: "Do I need to know my skin type before booking?",
    answer:
      "No. The consultation can help you better understand your skin type and what products may suit you.",
  },
  {
    question: "Can I speak with someone on WhatsApp before booking?",
    answer:
      "Yes. You can contact Zeedara through WhatsApp for booking support or questions.",
  },
];

// "How much…?" answered from the clinic's current services.
function priceFaq(services) {
  const question = "How much is the skincare consultation?";
  if (services.length === 0) {
    return {
      question,
      answer: "The price of each service is shown when you book, and paid securely at checkout.",
    };
  }
  if (services.length === 1) {
    const [only] = services;
    return {
      question,
      answer: `The ${only.name} costs ${formatAmount(only.price_ngn)} and lasts about ${durationLabel(only.duration_minutes)}.`,
    };
  }
  const cheapest = services.reduce((low, item) =>
    Number(item.price_ngn) < Number(low.price_ngn) ? item : low,
  );
  return {
    question,
    answer: `Prices start from ${formatAmount(cheapest.price_ngn)}. ${services
      .map((item) => `${item.name}: ${formatAmount(item.price_ngn)}`)
      .join("; ")}.`,
  };
}

/* -------------------------------------------------------------------------- */

function Hero() {
  const { skincareBookings } = useStoreFeatures();
  return (
    <section className="bg-[#faf4eb]">
      <div className="flex items-stretch">
        <img
          src={heroLeft}
          alt=""
          className="hidden w-[24%] shrink-0 object-cover xl:block"
        />
        <div className="flex flex-1 flex-col items-center gap-[18px] px-6 py-14 text-center lg:py-24">
          <img
            src={zeedaraLogo}
            alt="Zeedara"
            className="h-[36px] w-auto lg:h-[43px]"
          />
          <div className="relative flex flex-col items-center">
            <h1 className="font-['Anton'] text-[clamp(2.75rem,8vw,93px)] leading-[1.04] tracking-[-0.02em] text-black">
              PERSONALIZED
              <br aria-hidden />
              SKIN CARE
            </h1>
            <span className="-mt-[0.15em] font-['Abhaya_Libre'] text-[clamp(3.25rem,10vw,118px)] leading-none tracking-[-0.02em] text-(--primary-color)">
              Consultation
            </span>
          </div>
          <p className="max-w-[729px] text-[16px] leading-[1.48] text-black lg:text-[18px]">
            Get expert guidance on your skin concerns, product choices, and
            daily routine with a one-on-one skincare consultation tailored to
            your skin type.
          </p>
          <div className="flex flex-col gap-[18px] sm:flex-row">
            {skincareBookings && (
              <NavLink
                to="/account/skincare-consultations"
                className="flex items-center justify-center bg-(--primary-color) px-6 py-4 text-[16px] font-bold text-white transition-opacity hover:opacity-90"
              >
                BOOK A CONSULTATION
              </NavLink>
            )}
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 border-[1.5px] border-[#d6b176] bg-[#faf4eb] px-6 py-4 text-[16px] font-semibold text-(--primary-color) transition-colors hover:bg-[#f3e7d2]"
            >
              <MessageCircle className="size-6 shrink-0" strokeWidth={2} />
              CHAT ON WHATSAPP
            </a>
          </div>
        </div>
        <img
          src={heroRight}
          alt=""
          className="hidden w-[24%] shrink-0 object-cover xl:block"
        />
      </div>
    </section>
  );
}

function Covers() {
  const [active, setActive] = useState(0);
  return (
    <section className={`${SIDE} bg-white`}>
      <div className="flex flex-col overflow-hidden lg:flex-row">
        <div className="h-[300px] w-full shrink-0 overflow-hidden bg-black lg:h-auto lg:w-[45%]">
          <img src={coversImg} alt="" className="size-full object-cover" />
        </div>
        <div className="flex flex-1 flex-col gap-10 bg-white px-6 py-12 lg:px-11 lg:py-16">
          <h2 className="font-['Anton'] text-[clamp(2rem,4vw,52px)] leading-[1.21] tracking-[-0.02em] text-black">
            WHAT THE CONSULATION COVERS
          </h2>
          <div className="flex flex-col gap-6">
            {/* Step tabs */}
            <div className="flex items-center">
              {COVERS.map((_, i) => (
                <div key={i} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    className={`flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border font-['Anton'] text-[14px] transition-colors ${
                      i <= active
                        ? "border-(--primary-color) bg-(--primary-color) text-white"
                        : "border-[#dadde2] bg-white text-[#dadde2]"
                    }`}
                  >
                    {i + 1}
                  </button>
                  {i < COVERS.length - 1 && (
                    <span className="h-px w-6 bg-[#dadde2]" />
                  )}
                </div>
              ))}
            </div>
            {/* Active step */}
            <div className="flex flex-col gap-[7px]">
              <h3 className="font-['Anton'] text-[30px] leading-[1.4] text-black">
                {COVERS[active].title}
              </h3>
              <p className="text-[18px] leading-[1.48] text-black">
                {COVERS[active].desc}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// The clinic's bookable services, live from the public endpoint. Each
// "Book" opens the booking form with that service chosen.
function Services({ services }) {
  const { skincareBookings } = useStoreFeatures();
  if (services.items.length === 0) return null;
  return (
    <section className={`${SIDE} bg-[#faf4eb] py-16`}>
      <div className="flex flex-col gap-9">
        <div className="flex flex-col gap-4">
          <h2 className="font-['Anton'] text-[clamp(2rem,4vw,52px)] leading-[1.21] tracking-[-0.02em] text-black">
            OUR SERVICES
          </h2>
          <p className="max-w-[650px] text-[18px] leading-[1.48] text-black">
            Choose the session that fits your skin. The price shown is what
            you pay at checkout.
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.items.map((service) => (
            <li
              key={service.id}
              className="flex flex-col gap-4 border border-[#e6d3b3] bg-white p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-['Anton'] text-[24px] leading-[1.3] text-black">
                  {service.name}
                </h3>
                <span className="shrink-0 text-[18px] font-bold text-(--primary-color)">
                  {formatAmount(service.price_ngn)}
                </span>
              </div>
              <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#575f71]">
                <Clock className="size-4" strokeWidth={2} />
                {durationLabel(service.duration_minutes)}
              </p>
              {service.description && (
                <p className="text-[16px] leading-[1.48] text-black">
                  {service.description}
                </p>
              )}
              {skincareBookings && (
                <Link
                  to={`${NEW_ROUTE}?service=${encodeURIComponent(service.id)}`}
                  className="mt-auto flex w-fit items-center gap-2 bg-(--primary-color) px-5 py-3 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
                >
                  BOOK THIS SERVICE
                  <ArrowRight className="size-5 shrink-0" strokeWidth={2} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Products() {
  return (
    <section className="flex flex-col gap-12 py-16">
      <div className={`${SIDE} flex flex-col gap-4`}>
        <h2 className="font-['Anton'] text-[clamp(2rem,4vw,52px)] leading-[1.21] tracking-[-0.02em] text-black">
          WHAT ARE YOU LOOKING FOR
        </h2>
        <p className="max-w-[588px] text-[18px] leading-[1.48] text-black">
          After your consultation, we can recommend suitable skincare products
          from our store based on your skin type, concerns, and routine.
        </p>
      </div>
      <div className={`${SIDE}`}>
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {PRODUCTS.map((p) => (
            <div key={p.label} className="flex flex-col gap-5">
              <h3 className="font-['Anton'] text-[clamp(1.25rem,2vw,36px)] leading-[1.4] tracking-[-0.02em] text-black">
                {p.label}
              </h3>
              <div className="relative h-[452px] overflow-hidden bg-[#faf4eb]">
                <img
                  src={p.img}
                  alt={p.label}
                  className="size-full object-cover object-bottom"
                />
                {p.cta && (
                  <>
                    <span className="absolute inset-0 bg-(--primary-color) opacity-40" />
                    <Link
                      to="/products"
                      className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 bg-[#faf4eb] py-4 pl-6 pr-5 text-[16px] font-semibold text-(--primary-color) transition-colors hover:bg-white"
                    >
                      SEE ALL
                      <ArrowRight className="size-6 shrink-0" strokeWidth={2} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Understand() {
  const { skincareBookings } = useStoreFeatures();
  return (
    <section className="px-[clamp(1rem,4.5vw,144px)]">
      <div className="relative flex flex-col gap-6 overflow-hidden bg-[#efe0c8] px-6 py-12 lg:flex-row lg:items-center lg:px-[86px] lg:py-5">
        <div className="flex flex-col gap-6 lg:w-1/2">
          <div className="flex flex-col">
            <h2 className="font-['Anton'] text-[clamp(2.25rem,5vw,60px)] leading-[1.2] tracking-[-0.02em] text-black">
              UNDERSTAND YOUR
            </h2>
            <span className="font-['Abhaya_Libre'] text-[clamp(2.75rem,6vw,69px)] leading-none tracking-[-0.02em] text-(--primary-color)">
              Skin better
            </span>
          </div>
          <p className="max-w-[650px] text-[18px] leading-[1.48] text-black">
            Choosing the right skincare products can be confusing. Our skincare
            consultation helps you understand your skin type, identify possible
            causes of your concerns, and build a simple routine that works for
            you.
          </p>

          {skincareBookings && (
          <NavLink
            to="/account/skincare-consultations"
            className="cta-button text-center uppercase text-[12px] sm:text-[13px] lg:text-[14px] lg:text-start bg-(--primary-color) cursor-pointer text-white font-semibold tracking-[0.28px] py-2.5 lg:py-3 px-6 w-fit hover:bg-[#573b0f] transition-colors duration-300"
          >
            Book a Consultation
          </NavLink>
          )}
        </div>
        <img
          src={understandImg}
          alt=""
          className="w-full object-cover lg:absolute lg:right-[52px] lg:top-0 lg:h-full lg:w-[calc(50%-52px)]"
        />
      </div>
    </section>
  );
}

function Skincare() {
  const services = useSkincareServices();
  const faqs = [priceFaq(services.items), ...SKINCARE_FAQS];
  return (
    <div className="skincare-clinic bg-white">
      {/* Reachable at both /skincare and /skincare-clinic. The canonical is
          pinned to one of them so the pair isn't read as duplicate content —
          /skincare-clinic, because that's what the nav links to and what the
          sitemap lists. */}
      <Seo
        title="Skincare Clinic"
        description="Zeedara's skincare clinic — cleansers, toners, serums and routines matched to your skin, with guidance from our team and delivery across Nigeria."
        canonical="/skincare-clinic"
        jsonLd={faqSchema(faqs)}
      />
      <Hero />
      <Covers />
      <Services services={services} />
      <Products />
      <Understand />
      <Faq faqs={faqs} />
    </div>
  );
}

export default Skincare;
