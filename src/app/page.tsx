
"use client";
import { useState, useEffect, useRef } from "react";
import { db } from "../lib/database";

import {
  Scissors, Mic, Plus, Search, Clock, CheckCircle2,
  ClipboardList, CalendarDays, ArrowUpRight, Sparkles,
  Shirt, Languages, ShieldCheck, Volume2, Menu, X,
  ChevronRight, Ruler, Headphones, PackageCheck
} from "lucide-react";

type Order = {
  id: number;
  customer: string;
  garment: string;
  detail: string;
  date: string;
  status: "Pending" | "Completed";
};

const photos = {
  hero: "https://i.pinimg.com/736x/32/f6/63/32f6632a7c3f540a13df51e681c2bef6.jpg",
  sewing: "https://i.pinimg.com/1200x/4b/3e/fa/4b3efa20687b0d3f963574722b8573b9.jpg",
  fabric: "https://i.pinimg.com/736x/a8/4a/25/a84a252c50c0369e9350086a1d2b2d5f.jpg",
  fashion: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900",
  clothes: "https://i.pinimg.com/1200x/18/c3/7f/18c37f3ed9f39affb0fb3e4dd9160f06.jpg",
};

export default function Home() {
  
const [orders, setOrders] = useState<Order[]>([]);

useEffect(() => {
  async function loadOrders() {
    await db.transaction("rw", db.orders, async () => {
      const count = await db.orders.count();

      if (count === 0) {
        await db.orders.bulkAdd([
          {
            id: 24,
            customer: "Rahul Patil",
            garment: "Blue Kurta",
            detail: "Sleeves · 0.5 inch shorter",
            date: "Friday",
            status: "Pending",
          },
          {
            id: 25,
            customer: "Priya Sharma",
            garment: "Salwar Suit",
            detail: "Waist adjustment",
            date: "Saturday",
            status: "Pending",
          },
          {
            id: 26,
            customer: "Amit Deshmukh",
            garment: "Formal Shirt",
            detail: "Sleeve fitting",
            date: "Today",
            status: "Completed",
          },
        ]);
      }
    });

    const savedOrders = await db.orders.toArray();
    setOrders(savedOrders as Order[]);
  }

  loadOrders();
}, []);


  const [search, setSearch] = useState("");
  const [listening, setListening] = useState(false);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const recordingMode = useRef<"order" | "review">("order");
const audioChunks = useRef<Blob[]>([]);

const [transcript, setTranscript] = useState("");
const [loading, setLoading] = useState(false);
const [voiceError, setVoiceError] = useState("");
const [customerName, setCustomerName] = useState("");
const [garmentName, setGarmentName] = useState("");
const [alteration, setAlteration] = useState("");
const [pickupDate, setPickupDate] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const pending = orders.filter((o) => o.status === "Pending").length;
  const completed = orders.filter((o) => o.status === "Completed").length;

 function pendingForDay(day: string) {
  return orders.filter(
    (order) =>
      order.status === "Pending" &&
      order.date.trim().toLowerCase() === day.trim().toLowerCase()
  );
}

const searchText = search.trim().toLowerCase();

const filteredOrders = searchText.startsWith("due:")
  ? pendingForDay(searchText.slice(4))
  : orders.filter((order) =>
      `${order.customer} ${order.garment} ${order.id}`
        .toLowerCase()
        .includes(searchText)
    );

  


async function addOrder() {
  const customer = prompt("Enter customer name:");
  if (!customer || !customer.trim()) return;

  const garment = prompt("Enter garment name:");
  if (!garment || !garment.trim()) return;

  const detail = prompt("Enter alteration details:");
  if (detail === null) return;

  const date = prompt("Enter pickup day:");
  if (!date || !date.trim()) return;

  const newOrder = {
    customer: customer.trim(),
    garment: garment.trim(),
    detail: detail.trim(),
    date: date.trim(),
    status: "Pending" as const,
  };

  const id = await db.orders.add(newOrder);


  setOrders((previous) => [
    { ...newOrder, id: Number(id) },
    ...previous,
  ]);

  document.getElementById("orders")?.scrollIntoView({
    behavior: "smooth",
  });
}
function readOrderAloud() {
  if (!("speechSynthesis" in window)) {
    setVoiceError("Voice playback is unavailable. Please review the details on screen.");
    return;
  }

  const details = [
    customerName.trim() && `Customer: ${customerName.trim()}.`,
    garmentName.trim() && `Garment: ${garmentName.trim()}.`,
    alteration.trim() && `Alteration: ${alteration.trim()}.`,
    pickupDate.trim() && `Pickup: ${pickupDate.trim()}.`,
  ].filter(Boolean);

  if (details.length === 0) {
    setVoiceError("Enter the order details first.");
    return;
  }

  window.speechSynthesis.cancel();
  setVoiceError("");

  const speech = new SpeechSynthesisUtterance(details.join(" "));
  speech.lang = "en-IN";
  speech.rate = 0.9;

  speech.onerror = (event) => {
    if (event.error !== "interrupted" && event.error !== "canceled") {
      setVoiceError("Could not play the order aloud. Please check the details on screen.");
    }
  };

  window.speechSynthesis.speak(speech);
}
async function saveVoiceOrder() {
  if (!customerName.trim() || !garmentName.trim() || !pickupDate.trim()) {
    setVoiceError("Please enter customer name, garment and pickup day.");
    return;
  }

  try {
    const newOrder = {
      customer: customerName.trim(),
      garment: garmentName.trim(),
      detail: alteration.trim(),
      date: pickupDate.trim(),
      status: "Pending" as const,
    };

    const id = await db.orders.add(newOrder);
    setSearch("");

    setOrders((previous) => [
      { ...newOrder, id: Number(id) },
      ...previous,
    ]);

    setCustomerName("");
    setGarmentName("");
    setAlteration("");
    setPickupDate("");
    setTranscript("");
    setVoiceError("Order saved successfully!");

    document.getElementById("orders")?.scrollIntoView({
      behavior: "smooth",
    });

  } catch (error) {
    console.error("Save order error:", error);
    setVoiceError("Unable to save order. Please try again.");
  }
}

async function handleVoiceRecording() {
  if (listening) {
    mediaRecorder.current?.stop();
    setListening(false);
    return;
  }
  try {
    const mode = recordingMode.current;
recordingMode.current = "order";

setVoiceError("");
window.speechSynthesis?.cancel();

if (mode === "order") {
  setTranscript("");
}

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
    });

    const recorder = new MediaRecorder(stream);

    mediaRecorder.current = recorder;
    audioChunks.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.current.push(event.data);
      }
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());

      const audioBlob = new Blob(audioChunks.current, {
  type: "audio/webm",
});

      const formData = new FormData();

      formData.append("file", audioBlob, "recording.webm");

      setLoading(true);

      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            typeof result.error === "string"
              ? result.error
              : JSON.stringify(result.error)
          );
        }

        const text = (result.transcript || result.text || "").trim();

if (!text) {
  throw new Error("No speech was detected. Please record again.");
}
if (mode === "review") {
  const command = text.trim().replace(/[.!?।]+$/u, "").trim();

  if (/^(?:save order|save the order|save karo|सेव करो|सेव्ह करा)$/iu.test(command)) {
    await saveVoiceOrder();
    return;
  }

  const correction = command.match(
  /^(?:(?:change|update|set)\s+)?(customer|garment|alteration|pickup)\s+(?:(?:to|is)\s+)?(.+)$/i
);

  if (!correction) {
    setVoiceError(
  `Heard “${text}”. Try “Pickup Wednesday”, “Change alteration to waist fitting”, or “Save order”.`
);
    return;
  }

  const field = correction[1].toLowerCase();
  const value = correction[2].trim();

  switch (field) {
    case "customer":
      setCustomerName(value);
      break;
    case "garment":
      setGarmentName(value);
      break;
    case "alteration":
      setAlteration(value);
      break;
    case "pickup":
      setPickupDate(value);
      break;
  }

  setVoiceError("");
  return;
}
const dayQuestion = text.trim().match(
  /^(?:what(?:['’]s| is) due (?:on )?|show (?:pending )?orders for )(monday|tuesday|wednesday|thursday|friday|saturday|sunday)[.!?]*$/i
);

if (dayQuestion) {
  const day = dayQuestion[1];
  const matches = pendingForDay(day);

  setSearch(`due: ${day}`);
  setVoiceError("");

  const message = matches.length
    ? `Due on ${day}: ${matches
        .map((order) => `Order ${order.id}, ${order.garment} for ${order.customer}`)
        .join(". ")}.`
    : `No pending orders for ${day}.`;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.9;
    window.speechSynthesis.speak(speech);
  }

  document.getElementById("orders")?.scrollIntoView({
    behavior: "smooth",
  });

  return;
}
setTranscript(text);


// Example: Tanvi Bhamare, pink top, sleeves 2 inches shorter, pickup Friday.
const parts = text
  .replace(/[.!?।]+$/u, "")
  .split(/\s*[,;،।]\s*/u);

const lastPart = parts[parts.length - 1] || "";
const pickup = lastPart.match(
  /^(?:pick[\s-]*up|delivery|पिकअप|डिलीवरी|डिलिव्हरी)(?:[\s:–—-]+(.+)|((?:mon|tues|wednes|thurs|fri|satur|sun)day))$/iu
);

const pickupDay = (pickup?.[1] || pickup?.[2] || "").trim();
if (pickup) parts.pop();

// Handle a missing comma between the customer and garment.
// Example: "Riya Sharma White Skirt, WestFitting"
if (parts.length === 2) {
  const customerAndGarment = parts[0].trim();

  const garmentAtEnd =
    /\s+((?:(?:light|dark)\s+)?(?:(?:white|black|blue|pink|red|green|yellow|brown|grey|gray|purple|orange|cream|navy)\s+)?(?:skirt|top|kurta|kurti|shirt|blouse|dress|trousers|saree|salwar suit))$/i;

  const match = garmentAtEnd.exec(customerAndGarment);

  if (match) {
    const customer = customerAndGarment.slice(0, match.index).trim();
    const garment = match[1];
    parts.splice(0, 1, customer, garment);
  }
}

const hasOrderDetails = parts.length >= 3 && parts.every(Boolean);

setCustomerName(hasOrderDetails ? parts[0] : "");
setGarmentName(hasOrderDetails ? parts[1] : "");
setAlteration(hasOrderDetails ? parts.slice(2).join(", ") : "");
setPickupDate(pickupDay);

setVoiceError(
  hasOrderDetails && pickup
    ? ""
    : "Please use the transcript above to complete the missing fields."
);
      } catch (error) {
        setVoiceError(
          error instanceof Error
            ? error.message
            : "Transcription failed."
        );
      } finally {
        setLoading(false);
      }
    };

    recorder.start();
    setListening(true);

  } catch (error) {
    setVoiceError(
      error instanceof Error
        ? error.message
        : "Microphone access failed."
    );
  }
}
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8f7f2] text-[#252c29]">

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-[#e8e1d2] bg-[#f8f7f2]/95 backdrop-blur-lg">
        <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
          <a href="#home" className="flex items-center gap-3">
            <div className="rounded-xl bg-[#173f35] p-2.5 text-[#e6d4a8]">
              <Scissors size={25} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide text-[#173f35]">
                Naap Bol<span className="text-[#c6a15b]">.</span>
              </h1>
              <p className="text-[10px] tracking-[2px] text-gray-500">
                SMART TAILORING ASSISTANT
              </p>
            </div>
          </a>

          <div className="hidden items-center gap-8 text-sm font-medium text-gray-600 lg:flex">
            <a href="#home" className="transition hover:text-[#b18b48]">Home</a>
            <a href="#gallery" className="transition hover:text-[#b18b48]">Collection</a>
            <a href="#orders" className="transition hover:text-[#b18b48]">Orders</a>
            <a href="#how-it-works" className="transition hover:text-[#b18b48]">How it works</a>
            <a href="#features" className="transition hover:text-[#b18b48]">Features</a>
          </div>

          <a href="#voice" className="hidden rounded-full bg-[#173f35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#245b4a] lg:block">
            Start an Order <ArrowUpRight className="ml-1 inline" size={16} />
          </a>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg border border-[#e8e1d2] p-2 lg:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <div className="space-y-4 border-t border-[#e8e1d2] bg-[#f8f7f2] px-6 py-5 lg:hidden">
            {[
              ["Home", "#home"],
              ["Collection", "#gallery"],
              ["Orders", "#orders"],
              ["How it works", "#how-it-works"],
              ["Features", "#features"],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="block text-sm font-medium"
              >
                {label}
              </a>
            ))}
          </div>
        )}
      </nav>

      {/* HERO */}
      <section id="home" className="relative overflow-hidden">
        <div className="absolute -right-32 top-0 h-96 w-96 rounded-full bg-[#e6d4a8]/30 blur-3xl" />

        <div className="relative mx-auto grid w-full max-w-[1500px] items-center gap-12 px-5 py-16 sm:px-8 md:grid-cols-2 md:px-12 md:py-24">

          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d8c69d] bg-[#f2ead8] px-4 py-2 text-xs font-semibold tracking-wide text-[#806331]">
              <Sparkles size={15} /> SMART TAILORING EXPERIENCE
            </span>

            <h2 className="mt-7 text-5xl font-bold leading-[1.12] tracking-tight text-[#173f35] md:text-6xl xl:text-7xl">
              Your voice.
              <br />
              Your orders.
              <br />
              <span className="text-[#b18b48]">Perfect fittings.</span>
            </h2>

            <p className="mt-6 max-w-lg text-base leading-8 text-gray-600 md:text-lg">
              Every measurement remembered. Every fitting organised.
              Your tailoring assistant, made simple.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a href="#voice" className="rounded-full bg-[#173f35] px-7 py-4 font-semibold text-white shadow-lg transition hover:-translate-y-1 hover:bg-[#245b4a]">
                <Mic className="mr-2 inline" size={18} />
                Try Voice Orders
              </a>
              <a href="#gallery" className="rounded-full border border-[#c6a15b] px-7 py-4 font-semibold text-[#173f35] transition hover:bg-[#f0e8d7]">
                Explore <ChevronRight className="ml-1 inline" size={17} />
              </a>
            </div>

            <div className="mt-9 flex flex-wrap gap-6 text-sm text-gray-500">
              <span><CheckCircle2 className="mr-1 inline text-[#b18b48]" size={17} /> Easy to use</span>
              <span><CheckCircle2 className="mr-1 inline text-[#b18b48]" size={17} /> Voice-first</span>
              <span><CheckCircle2 className="mr-1 inline text-[#b18b48]" size={17} /> Organised orders</span>
            </div>
          </div>

          {/* HERO PHOTO */}
          <div className="relative mx-auto w-full max-w-2xl">
            <div className="relative h-[390px] overflow-hidden rounded-[2rem] border-[5px] border-white shadow-2xl shadow-[#173f35]/15 sm:h-[470px]">
              <img
                src={photos.hero}
                alt="Tailoring and fashion workspace"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#102d25]/80 via-transparent to-transparent" />

              <div className="absolute bottom-8 left-7 right-7 text-white">
                <span className="text-xs font-semibold tracking-[3px] text-[#e6d4a8]">
                  THE ART OF TAILORING
                </span>
                <h3 className="mt-3 text-3xl font-bold sm:text-4xl">
                  Craft your style.
                  <br />Perfect every detail.
                </h3>
              </div>
            </div>

            <div className="absolute -left-3 top-12 rounded-2xl border border-[#eee5d3] bg-white p-4 shadow-xl sm:-left-7">
              <Mic className="text-[#b18b48]" size={25} />
              <p className="mt-2 text-xs font-bold text-[#173f35]">Voice enabled</p>
            </div>

            <div className="absolute -bottom-5 -right-2 rounded-2xl bg-[#173f35] p-4 text-white shadow-xl sm:-right-6">
              <p className="text-xs text-[#e6d4a8]">YOUR WORKSPACE</p>
              <p className="mt-1 font-bold">All organised ✓</p>
            </div>
          </div>
        </div>
      </section>

      {/* PHOTO COLLECTION */}
      <section id="gallery" className="bg-[#eeeade] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1500px] px-5 sm:px-8 md:px-12">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[3px] text-[#a17d40]">
                THE TAILORING WORLD
              </p>
              <h2 className="mt-3 text-3xl font-bold text-[#173f35] md:text-4xl">
                Crafted with care.
              </h2>
            </div>
            <span className="text-sm text-gray-500">Style · Precision · Craft</span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <PhotoCard
              src={photos.sewing}
              title="The art of making"
              className="sm:col-span-2"
            />
            <PhotoCard src={photos.fabric} title="Every thread matters" />
            <PhotoCard src={photos.fashion} title="Made for your style" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <PhotoCard src={photos.clothes} title="Your style, your fit" />
            <div className="flex min-h-[250px] flex-col justify-center rounded-3xl bg-[#173f35] p-8 text-white md:p-12">
              <Scissors className="text-[#e6d4a8]" size={36} />
              <h3 className="mt-5 text-3xl font-bold">Speak. Save. Sew.</h3>
              <p className="mt-3 text-sm text-[#d0d9d3]">
                Less paperwork. More craftsmanship.
              </p>
              <a href="#voice" className="mt-6 inline-flex items-center text-sm font-semibold text-[#e6d4a8]">
                Explore voice orders <ArrowUpRight className="ml-2" size={17} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="bg-[#173f35] py-10 text-white">
        <div className="mx-auto grid w-full max-w-[1500px] grid-cols-1 gap-8 px-5 sm:grid-cols-3 sm:px-8 md:px-12">
          <Stat icon={<ClipboardList />} title="Total Orders" value={orders.length} />
          <Stat icon={<Clock />} title="Pending Orders" value={pending} />
          <Stat icon={<CheckCircle2 />} title="Completed Orders" value={completed} />
        </div>
      </section>

      {/* VOICE ASSISTANT */}
      <section id="voice" className="py-20 md:py-28">
        <div className="mx-auto grid w-full max-w-[1500px] items-center gap-12 px-5 sm:px-8 md:grid-cols-2 md:px-12">

          <div>
            <p className="text-xs font-bold tracking-[3px] text-[#a17d40]">
              YOUR VOICE IS ENOUGH
            </p>
            <h2 className="mt-4 text-4xl font-bold leading-tight text-[#173f35] md:text-5xl">
              Forget typing.
              <br />
              <span className="text-[#b18b48]">Just speak.</span>
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#eeeade] p-5">
                <Languages className="text-[#a17d40]" size={26} />
                <p className="mt-3 font-bold text-[#173f35]">Your language</p>
                <p className="mt-1 text-xs text-gray-500">Marathi · Hindi · English</p>
              </div>
              <div className="rounded-2xl bg-[#eeeade] p-5">
                <ShieldCheck className="text-[#a17d40]" size={26} />
                <p className="mt-3 font-bold text-[#173f35]">Your control</p>
                <p className="mt-1 text-xs text-gray-500">Review before saving</p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-[#e6dcc7] bg-white p-8 text-center shadow-xl shadow-[#173f35]/5 md:p-12">
            <div className={`mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-[#c6a15b] bg-[#f1e8d5] text-[#a17d40] ${listening ? "animate-pulse-gold" : ""}`}>
              <Mic size={48} />
            </div>

            <h3 className="mt-7 text-2xl font-bold text-[#173f35]">
              {listening ? "Voice demo active" : "Ready for a new order?"}
            </h3>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500">
              {listening
                ? "This is a visual preview. Real microphone recording will be connected separately."
                : "Preview the voice assistant interaction."}
            </p>

            <button
              onClick={handleVoiceRecording}
              className={`mx-auto mt-7 flex items-center justify-center gap-3 rounded-full px-9 py-4 font-semibold text-white transition hover:-translate-y-1 ${
                listening ? "bg-[#b18b48]" : "bg-[#173f35] hover:bg-[#245b4a]"
              }`}
            >
              <Mic size={21} />
              {listening ? "Stop Recording" : "Start Recording"}
            </button>

                {loading && (
                  <p className="mt-5 text-sm text-[#a17d40]">
                        Converting your voice into text...
                  </p>
            )}

{transcript && (
  <div className="mt-5 rounded-xl bg-[#f1e8d5] p-4 text-left">
    <p className="font-bold text-[#173f35]">
      Transcribed Text:
    </p>
    <p className="mt-2 text-sm text-gray-700">
      {transcript}
    </p>
  </div>
)}
{transcript && (
  <div className="mt-5 space-y-3 rounded-xl border border-[#e6dcc7] bg-[#fcfbf8] p-5 text-left">

    <h3 className="font-bold text-[#173f35]">
      Review Your Order
    </h3>

    <p className="text-xs text-gray-500">
      Check the details before saving.
    </p>

    <input
      value={customerName}
      onChange={(e) => setCustomerName(e.target.value)}
      placeholder="Customer name"
      className="w-full rounded-lg border p-3 outline-none"
    />

    <input
      value={garmentName}
      onChange={(e) => setGarmentName(e.target.value)}
      placeholder="Garment name"
      className="w-full rounded-lg border p-3 outline-none"
    />

    <input
      value={alteration}
      onChange={(e) => setAlteration(e.target.value)}
      placeholder="Alteration details"
      className="w-full rounded-lg border p-3 outline-none"
    />

    <input
      value={pickupDate}
      onChange={(e) => setPickupDate(e.target.value)}
      placeholder="Pickup day"
      className="w-full rounded-lg border p-3 outline-none"
/>
    <div className="grid gap-3">
  <button
    type="button"
    disabled={loading}
    onClick={() => {
      if (!listening) {
        recordingMode.current = "review";
      }
      void handleVoiceRecording();
    }}
    className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#173f35] px-4 font-semibold text-[#173f35] disabled:opacity-50"
  >
    <Mic size={18} aria-hidden="true" />
    {loading
      ? "Processing…"
      : listening
        ? "Stop Recording"
        : "Speak a Correction or Save"}
  </button>

  <button
    type="button"
    disabled={loading || listening}
    onClick={readOrderAloud}
    className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#173f35] px-4 font-semibold text-[#173f35] disabled:opacity-50"
  >
    <Volume2 size={18} aria-hidden="true" />
    Read Order Aloud
  </button>

  <button
    type="button"
    disabled={loading || listening}
    onClick={saveVoiceOrder}
    className="flex h-12 w-full items-center justify-center rounded-full bg-[#173f35] px-4 font-semibold text-white disabled:opacity-50"
  >
    Save Order
  </button>
</div>

  </div>
)}

{voiceError && (
  <p className="mt-4 text-sm text-red-600">
    {voiceError}
  </p>
)}

            <div className="mt-7 flex items-center justify-center gap-2 text-xs text-gray-400">
              <Volume2 size={16} />
              Voice confirmation preview
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-[#eeeade] py-20 md:py-24">
        <div className="mx-auto w-full max-w-[1500px] px-5 sm:px-8 md:px-12">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[3px] text-[#a17d40]">
              SIMPLE BY DESIGN
            </p>
            <h2 className="mt-4 text-3xl font-bold text-[#173f35] md:text-4xl">
              How Naap Bol works
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Step number="01" icon={<Mic />} title="Speak" description="Tell us about the fitting." />
            <Step number="02" icon={<Sparkles />} title="Understand" description="Organise every instruction." />
            <Step number="03" icon={<ShieldCheck />} title="Confirm" description="Review and correct details." />
            <Step number="04" icon={<PackageCheck />} title="Save" description="Keep the order organised." />
          </div>
        </div>
      </section>

      {/* ORDERS */}
      <section id="orders" className="py-20 md:py-24">
        <div className="mx-auto w-full max-w-[1500px] px-5 sm:px-8 md:px-12">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-bold tracking-[3px] text-[#a17d40]">
                YOUR WORKSPACE
              </p>
              <h2 className="mt-3 text-3xl font-bold text-[#173f35] md:text-4xl">
                Recent orders
              </h2>
            </div>

            <button onClick={addOrder} className="rounded-full bg-[#173f35] px-6 py-3 font-semibold text-white transition hover:bg-[#245b4a]">
              <Plus className="mr-2 inline" size={18} /> Add sample order
            </button>
          </div>

          <div className="mt-8 rounded-3xl border border-[#e9e2d4] bg-white p-5 shadow-sm sm:p-7">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={19} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, order or garment..."
                className="w-full rounded-xl border border-[#e8e1d2] bg-[#fcfbf8] py-3 pl-12 pr-4 outline-none focus:border-[#c6a15b]"
              />
            </div>

            <div className="mt-6 space-y-4">
              {filteredOrders.map((order) => (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eee9de] p-5 transition hover:border-[#c6a15b] hover:shadow-md">
                  <div className="flex items-center gap-4">
                    <div className="rounded-xl bg-[#edf0e9] p-3 text-[#245b4a]">
                      <Shirt size={26} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#a17d40]">ORDER #{order.id}</p>
                      <h3 className="mt-1 font-bold text-[#173f35]">{order.garment}</h3>
                      <p className="mt-1 text-sm text-gray-500">{order.customer} · {order.detail}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right text-sm text-gray-500">
                      <CalendarDays className="mr-1 inline" size={15} />
                      {order.date}
                    </div>
                    <span className={`rounded-full px-4 py-2 text-xs font-bold ${
                      order.status === "Pending"
                        ? "bg-[#f8ecd5] text-[#916c2c]"
                        : "bg-[#e8f1e9] text-[#245b4a]"
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}

              {filteredOrders.length === 0 && (
                <p className="py-10 text-center text-gray-500">No matching orders found.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="bg-[#173f35] py-20 text-white md:py-24">
        <div className="mx-auto w-full max-w-[1500px] px-5 sm:px-8 md:px-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[3px] text-[#e6d4a8]">
              MADE FOR EVERYDAY TAILORING
            </p>
            <h2 className="mt-4 text-3xl font-bold md:text-5xl">
              More than an order book.
              <span className="text-[#e6d4a8]"> Your smart assistant.</span>
            </h2>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <Feature icon={<Languages />} title="Speak your language" description="Marathi, Hindi and English support." />
            <Feature icon={<Ruler />} title="Clear fitting details" description="Measurements and alterations organised." />
            <Feature icon={<CalendarDays />} title="Pickup tracking" description="Find pending orders by delivery date." />
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-5 py-20 text-center md:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0e7d4] text-[#a17d40]">
            <Scissors size={32} />
          </div>
          <h2 className="mt-7 text-3xl font-bold text-[#173f35] md:text-4xl">
            Less confusion. Better fittings.
          </h2>
          <p className="mt-4 text-gray-500">
            Let your voice do the paperwork.
          </p>
          <a href="#voice" className="mt-8 inline-flex rounded-full bg-[#173f35] px-8 py-4 font-semibold text-white transition hover:-translate-y-1 hover:bg-[#245b4a]">
            Get Started <ArrowUpRight className="ml-2" size={18} />
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#e7dfd0] bg-[#f0eee6]">
        <div className="mx-auto flex w-full max-w-[1500px] flex-wrap items-center justify-between gap-5 px-5 py-8 sm:px-8 md:px-12">
          <div className="flex items-center gap-3">
            <Scissors className="text-[#a17d40]" size={24} />
            <div>
              <p className="font-bold text-[#173f35]">Naap Bol.</p>
              <p className="text-xs text-gray-500">Speak. Save. Sew.</p>
            </div>
          </div>
          <p className="text-sm text-gray-500">A smarter order book for neighbourhood tailors.</p>
          <p className="text-xs text-gray-400">© 2026 Naap Bol</p>
        </div>
      </footer>
    </main>
  );
}

function PhotoCard({
  src,
  title,
  className = "",
}: {
  src: string;
  title: string;
  className?: string;
}) {
  return (
    <div className={`group relative h-[280px] overflow-hidden rounded-3xl sm:h-[330px] ${className}`}>
      <img
        src={src}
        alt={title}
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
      <h3 className="absolute bottom-6 left-6 text-xl font-bold text-white sm:text-2xl">
        {title}
      </h3>
    </div>
  );
}

function Stat({
  icon,
  title,
  value,
}: {
  icon: React.ReactNode;
  title: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-center gap-5">
      <div className="rounded-2xl border border-[#c6a15b]/40 bg-white/5 p-4 text-[#e6d4a8]">
        {icon}
      </div>
      <div>
        <p className="text-sm text-[#d0d9d3]">{title}</p>
        <p className="mt-1 text-3xl font-bold">{value}</p>
      </div>
    </div>
  );
}

function Step({
  number,
  icon,
  title,
  description,
}: {
  number: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e1d7c3] bg-[#f8f7f2] p-6 transition duration-300 hover:-translate-y-2 hover:shadow-xl">
      <div className="flex items-center justify-between">
        <div className="rounded-xl bg-[#173f35] p-3 text-[#e6d4a8]">{icon}</div>
        <span className="text-3xl font-bold text-[#d9c9a5]">{number}</span>
      </div>
      <h3 className="mt-6 text-xl font-bold text-[#173f35]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-gray-500">{description}</p>
    </div>
  );
}

function Feature({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-7 transition duration-300 hover:-translate-y-2 hover:border-[#c6a15b]/60 hover:bg-white/10">
      <div className="inline-flex rounded-xl bg-[#c6a15b]/15 p-4 text-[#e6d4a8]">
        {icon}
      </div>
      <h3 className="mt-5 text-xl font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#d0d9d3]">{description}</p>
    </div>
  );
}
