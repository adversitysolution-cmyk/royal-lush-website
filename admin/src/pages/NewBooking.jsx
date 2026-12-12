import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiArrowLeft, HiArrowRight, HiOutlineCheck } from "react-icons/hi2";
import { getToday, searchAvailability } from "../api";
import { placeHold, releaseHold, confirmHold } from "../api/frontdesk-extra";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays } from "../lib/dates";
import { formatMoney } from "../lib/format";
import { Button, PageHeader, useToast } from "../components/ui";
import Stepper from "../components/newbooking/Stepper";
import Summary from "../components/newbooking/Summary";
import StepDates from "../components/newbooking/StepDates";
import { validateGuest, validateStay } from "../components/newbooking/validation";
import StepRoom from "../components/newbooking/StepRoom";
import StepGuest from "../components/newbooking/StepGuest";
import StepPayment from "../components/newbooking/StepPayment";
import StepDone from "../components/newbooking/StepDone";
import { payNowAmount } from "../components/newbooking/pricing";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const HEADINGS = [
  ["Dates & guests", "When is the stay and who's coming?"],
  ["Room & rate", "Live availability and prices for the chosen dates."],
  ["Guest details", "Find a returning guest or add a new one."],
  ["Payment", "Take a deposit now or let the guest pay at check-in."],
  ["Booking confirmed", "The reservation is in the system and the room is blocked."],
];

const EMPTY_GUEST = { existingId: null, name: "", email: "", phone: "", city: "" };

function initialState(params, today, canCollect) {
  const ci = params.get("checkIn");
  const co = params.get("checkOut");
  const checkIn = ci && ISO.test(ci) && ci >= today ? ci : today;
  const checkOut = co && ISO.test(co) && co > checkIn ? co : addDays(checkIn, 1);
  const stay = { checkIn, checkOut, adults: 2, children: 0, source: "phone" };
  const deepLinked = Boolean(ci && co) && !Object.keys(validateStay(stay, today)).length;
  return {
    step: deepLinked ? 1 : 0,
    stay,
    sel: { typeId: params.get("typeId") || "", unitId: params.get("unitId") || "", ratePlan: "Standard" },
    pay: { mode: canCollect ? "now" : "desk", share: 0.5, method: "upi" },
  };
}

export default function NewBooking() {
  const [params, setParams] = useSearchParams();
  const today = getToday();
  const { can, user } = useRole();
  const canCollect = can("payments.collect");
  const toast = useToast();

  const [init] = useState(() => initialState(params, today, canCollect));
  const [step, setStep] = useState(init.step);
  const [stay, setStay] = useState(init.stay);
  const [sel, setSel] = useState(init.sel);
  const [guest, setGuest] = useState(EMPTY_GUEST);
  const [requests, setRequests] = useState("");
  const [pay, setPay] = useState(init.pay);
  const [quote, setQuote] = useState(null); // snapshot of the chosen room's price when the hold is placed
  const [hold, setHold] = useState(null);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState({});
  const [conflict, setConflict] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [busy, setBusy] = useState(false);

  // ---- Live availability (only while on the room step) ----
  const avail = useApi(
    () => (step === 1 ? searchAvailability({ checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults, children: stay.children }) : Promise.resolve(null)),
    [step, stay.checkIn, stay.checkOut, stay.adults, stay.children]
  );
  const item = step === 1 ? avail.data?.find((x) => x.roomType.id === sel.typeId) : null;
  // A deep-linked or previously picked room that isn't free for these dates any more.
  const staleUnit = Boolean(item && sel.unitId && !item.units.some((u) => u.id === sel.unitId));
  const liveQuote = item?.bookable ? { roomType: item.roomType, nightly: item.nightly, total: item.total, unitCode: item.units.find((u) => u.id === sel.unitId)?.code ?? null } : null;
  const shownQuote = step === 1 ? liveQuote : quote;
  const notice = conflict ?? (staleUnit ? { title: "The requested room isn't free for these dates", detail: "Pick another room, or choose \"Assign later\"." } : null);

  // ---- Release the hold if the user leaves the wizard ----
  const holdRef = useRef(null);
  useEffect(() => {
    holdRef.current = hold;
  }, [hold]);
  useEffect(() => () => holdRef.current && releaseHold(holdRef.current.reference), []);

  // ---- Move focus to the step heading on step change ----
  const headingRef = useRef(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const dropHold = () => {
    if (hold) releaseHold(hold.reference, user.label);
    setHold(null);
  };

  const goTo = (i) => {
    if (i <= 1) dropHold();
    setErrors({});
    setSubmitError(null);
    setStep(i);
  };

  const bookingPayload = () => ({
    typeId: sel.typeId,
    unitId: sel.unitId || null,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    adults: stay.adults,
    children: stay.children,
    guest: { name: guest.name.trim(), email: guest.email.trim(), phone: guest.phone.trim(), city: guest.city.trim() },
    ratePlan: sel.ratePlan,
    payment: pay.mode === "now" && canCollect ? { amount: payNowAmount(quote.total, pay), method: pay.method } : null,
    source: stay.source,
    note: requests.trim() || undefined,
  });

  const backToRooms = (e) => {
    setConflict({ title: e.title || "Room no longer available", detail: e.detail || e.message });
    setSel((s) => ({ ...s, unitId: "" }));
    setHold(null);
    setErrors({});
    setStep(1);
    toast("That room was just taken — please pick again", "error");
  };

  const next = async (e) => {
    e.preventDefault();
    if (busy) return;
    setSubmitError(null);

    if (step === 0) {
      const errs = validateStay(stay, today);
      setErrors(errs);
      if (Object.keys(errs).length) return;
      setConflict(null);
      setStep(1);
      return;
    }

    if (step === 1) {
      if (!liveQuote || staleUnit) {
        setErrors({ room: staleUnit ? "Choose a free room or \"Assign later\"." : item && !item.bookable ? `${item.roomType.name} isn't available: ${item.reason}. Choose another type.` : "Choose an available room type to continue." });
        return;
      }
      setErrors({});
      setBusy(true);
      try {
        const h = await placeHold({ typeId: sel.typeId, unitId: sel.unitId || null, checkIn: stay.checkIn, checkOut: stay.checkOut, adults: stay.adults, children: stay.children }, user.label);
        setHold(h);
        setQuote(liveQuote);
        setConflict(null);
        setStep(2);
      } catch (err) {
        if (err.status === 409) {
          setConflict({ title: err.title, detail: err.detail });
          setSel((s) => ({ ...s, unitId: "" }));
          avail.reload();
        } else setErrors({ room: err.detail || err.message });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (step === 2) {
      const errs = guest.existingId ? {} : validateGuest(guest);
      setErrors(errs);
      if (!Object.keys(errs).length) setStep(3);
      return;
    }

    if (step === 3) {
      setBusy(true);
      try {
        const booking = await confirmHold(hold?.reference, bookingPayload(), user.label);
        setHold(null);
        setResult(booking);
        setStep(4);
        toast(`${booking.reference} confirmed — email sent to ${booking.guest.email}`);
        if (params.toString()) setParams({}, { replace: true });
      } catch (err) {
        if (err.status === 409) {
          if (hold) releaseHold(hold.reference, user.label);
          backToRooms(err);
        } else setSubmitError(err);
      } finally {
        setBusy(false);
      }
    }
  };

  const reset = () => {
    setStep(0);
    setStay({ checkIn: today, checkOut: addDays(today, 1), adults: 2, children: 0, source: "phone" });
    setSel({ typeId: "", unitId: "", ratePlan: "Standard" });
    setGuest(EMPTY_GUEST);
    setRequests("");
    setPay({ mode: canCollect ? "now" : "desk", share: 0.5, method: "upi" });
    setQuote(null);
    setHold(null);
    setResult(null);
    setErrors({});
    setConflict(null);
  };

  const nextLabel = step === 3 ? (pay.mode === "now" && quote ? `Confirm & record ${formatMoney(payNowAmount(quote.total, pay))}` : "Confirm booking") : step === 1 ? "Hold room & continue" : "Next";

  return (
    <>
      <PageHeader eyebrow="Bookings" title="New Booking" subtitle="Phone and walk-in reservations: check availability, hold the room, take details and confirm." />
      <Stepper step={step} onGo={goTo} locked={step === 4 || busy} />

      <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <section className="card min-w-0 p-5 sm:p-6" aria-labelledby="step-heading">
          <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-[26px] leading-tight text-forest-900 outline-none">
            <span className="sr-only">Step {step + 1} of 5: </span>
            {HEADINGS[step][0]}
          </h2>
          <p className="mt-1 text-sm text-muted">{HEADINGS[step][1]}</p>

          {step === 4 ? (
            <div className="mt-5">
              <StepDone booking={result} onAnother={reset} />
            </div>
          ) : (
            <form onSubmit={next} noValidate className="mt-5">
              {step === 0 && <StepDates stay={stay} setStay={setStay} errors={errors} today={today} />}
              {step === 1 && <StepRoom avail={avail} sel={sel} setSel={setSel} conflict={notice} error={errors.room} />}
              {step === 2 && <StepGuest guest={guest} setGuest={setGuest} requests={requests} setRequests={setRequests} errors={errors} clearErrors={() => setErrors({})} />}
              {step === 3 && <StepPayment pay={pay} setPay={setPay} total={quote?.total ?? 0} email={guest.email} canCollect={canCollect} error={submitError} />}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {step > 0 ? (
                  <Button icon={HiArrowLeft} onClick={() => goTo(step - 1)} disabled={busy}>
                    Back
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit" variant="primary" disabled={busy} aria-busy={busy || undefined}>
                  {busy ? "Please wait…" : nextLabel}
                  {!busy && (step === 3 ? <HiOutlineCheck aria-hidden /> : <HiArrowRight aria-hidden />)}
                </Button>
              </div>
            </form>
          )}
        </section>

        <div className="xl:sticky xl:top-6">
          <Summary stay={stay} quote={shownQuote} sel={sel} guest={guest} pay={pay} hold={hold} done={step === 4} />
        </div>
      </div>
    </>
  );
}
