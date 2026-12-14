/* eslint-disable react/prop-types */
import { useMemo, useRef, useState } from "react";
import { FiPlus, FiUpload, FiX } from "react-icons/fi";
import { useNavigate, useParams } from "react-router";
import { useFormik } from "formik";
import html2canvas from "html2canvas";
import InputField from "../../components/auth/InputField";
import TimePickerField from "../../components/global/TimePickerField";
import FilterSelectableField from "../../components/global/FilterSelectableField";
import RichTextEditor from "../../components/global/RichTextEditor";
import { flyerData } from "../../static/MockData";
import { createFlyerSchema } from "../../schema/app/appSchema";
import ProceedFlayerModal from "../../components/flayer/ProceedFlayerModal";
import SelectChannelModal from "../../components/flayer/SelectChannelModal";
import SendInvitationModal from "../../components/flayer/SendInvitationModal";
import FlayerFeeModal from "../../components/flayer/FlayerFeeModal";
import AuthSuccessModal from "../../components/auth/AuthSuccessModal";
import { useCreateCampaign } from "../../hooks/mutations/OnboardingMutations";
import { SuccessToast, ErrorToast } from "../../components/global/Toaster";
import { eventTypes } from "../../static/LoungeDetailTabs";

const formatDate = (date) => date ? new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
const formatTime = (time) => {
  if (!time) return "";
  if (typeof time === "string") return time;
  return new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};
const emptyFlyerDetails = () => ({ eventTitle: "", eventType: [], eventDate: null, startTime: null, endTime: null, address: "", additionalInfo: "" });

function FlyerCard({ formData, image, flyerRef }) {
  const time = [formatTime(formData.startTime), formatTime(formData.endTime)].filter(Boolean).join(" – ");
  const hasDetails = formData.eventTitle || formData.eventDate || time || formData.address || formData.additionalInfo;
  return (
    <div ref={flyerRef} className="relative flex h-[360px] w-[255px] shrink-0 items-end justify-center overflow-hidden rounded-2xl bg-slate-50 shadow-md">
      {image ? <img src={image} alt="Flyer preview" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[#fafbfc]" />}
      {hasDetails ? <div className={`relative z-10 m-3 w-full rounded-xl p-4 text-center text-white ${image ? "bg-black/65 backdrop-blur-sm" : "bg-slate-900/85"}`}>
        <h2 className="break-words text-lg font-bold">{formData.eventTitle || "Your event title"}</h2>
        <div className="mt-2 space-y-1 text-xs text-white/90">
          {formData.eventDate && <p>{formatDate(formData.eventDate)}</p>}{time && <p>{time}</p>}{formData.address && <p>{formData.address}</p>}
          {formData.additionalInfo && <p className="mt-2 border-t border-white/30 pt-2">{formData.additionalInfo}</p>}
        </div>
      </div> : !image && <div className="relative z-10 flex flex-col items-center gap-2 text-center text-slate-500"><span className="rounded-xl border bg-white p-3"><FiUpload size={20} /></span><strong className="text-xs">No Image Selected</strong><span className="max-w-[150px] text-[10px]">Upload a custom flyer image to preview</span></div>}
    </div>
  );
}

const CreateFlyer = () => {
  const navigate = useNavigate();
  const { flyerId } = useParams();
  const flyerRef = useRef(null);
  const flyerCardRefs = useRef({});
  const generatedBlobsRef = useRef({});
  const uploadRef = useRef(null);
  const { mutate: createCampaign, isPending: isSendingCampaign } = useCreateCampaign();
  const initial = flyerId ? flyerData.find((item) => String(item.id) === String(flyerId)) : null;
  const [flyers, setFlyers] = useState(() => [{ id: `${Date.now()}`, title: initial?.name || "Custom Flyer 1", image: initial?.image || null, file: null, details: emptyFlyerDetails() }]);
  const [activeFlyerId, setActiveFlyerId] = useState(flyers[0].id);
  const [sendProceed, setSendProceed] = useState(false);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState("email");
  const [sendInvitationModal, setSendInvitationModal] = useState(false);
  const [isFlayerFee, setIsFlayerFee] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pendingRecipients, setPendingRecipients] = useState([]);
  const [openField, setOpenField] = useState(null);
  const activeFlyer = useMemo(() => flyers.find((item) => item.id === activeFlyerId) || flyers[0], [flyers, activeFlyerId]);
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(0, 0, 0, 0);

  const formik = useFormik({
    initialValues: activeFlyer?.details || emptyFlyerDetails(),
    validationSchema: createFlyerSchema,
    onSubmit: () => handleSaveAndSend(),
  });
  const { handleBlur, setFieldTouched, errors, touched, validateForm } = formik;
  const values = activeFlyer?.details || emptyFlyerDetails();
  const setFieldValue = (field, value) => {
    formik.setFieldValue(field, value, true);
    updateActiveFlyer({ details: { ...values, [field]: value } });
  };
  const handleChange = (event) => setFieldValue(event.target.name, event.target.value);

  const updateActiveFlyer = (patch) => setFlyers((prev) => prev.map((item) => item.id === activeFlyerId ? { ...item, ...patch } : item));
  const selectFlyer = (flyer) => {
    setActiveFlyerId(flyer.id);
    formik.resetForm({ values: flyer.details || emptyFlyerDetails() });
  };
  const handleUpload = (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
      ErrorToast("Choose a JPEG or PNG image up to 10 MB."); return;
    }
    updateActiveFlyer({ file, image: URL.createObjectURL(file), title: file.name.replace(/\.[^.]+$/, "") || "Custom Flyer" });
  };
  const addFlyer = () => {
    if (flyers.length >= 3) return;
    const next = { id: `${Date.now()}-${Math.random()}`, title: `Custom Flyer ${flyers.length + 1}`, image: null, file: null, details: emptyFlyerDetails() };
    setFlyers((prev) => [...prev, next]); setActiveFlyerId(next.id);
    formik.resetForm({ values: next.details });
  };
  const removeFlyer = (id) => {
    if (flyers.length === 1) return;
    const next = flyers.filter((item) => item.id !== id);
    setFlyers(next);
    if (activeFlyerId === id) {
      setActiveFlyerId(next[0].id);
      formik.resetForm({ values: next[0].details || emptyFlyerDetails() });
    }
  };
  const markAllTouched = () => {
    const allFields = Object.keys(emptyFlyerDetails());
    allFields.forEach((field) => setFieldTouched(field, true, false));
  };

  const validateAllFlyers = async () => {
    for (let index = 0; index < flyers.length; index += 1) {
      const flyer = flyers[index];
      const details = flyer.details || emptyFlyerDetails();
      try {
        await createFlyerSchema.validate(details, { abortEarly: false });
      } catch {
        if (flyer.id !== activeFlyerId) {
          setActiveFlyerId(flyer.id);
          await formik.resetForm({ values: details });
        }
        setTimeout(() => {
          markAllTouched();
          validateForm(details);
        }, 0);
        ErrorToast(`Please complete all required fields for Flyer ${index + 1}.`);
        return false;
      }
    }
    return true;
  };

  const captureFlyerBlob = async (node) => {
    if (!node) return null;
    try {
      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false,
      });
      return await new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob || null), "image/png", 1);
      });
    } catch (error) {
      console.error("Flyer export failed:", error);
      return null;
    }
  };

  const handleSaveAndSend = async () => {
    markAllTouched();
    const allValid = await validateAllFlyers();
    if (!allValid) return;

    setIsGenerating(true);
    try {
      const blobs = await Promise.all(
        flyers.map((flyer) => {
          const node =
            flyer.id === activeFlyerId && flyerRef.current
              ? flyerRef.current
              : flyerCardRefs.current[flyer.id];
          return captureFlyerBlob(node);
        })
      );

      const blobMap = {};
      flyers.forEach((flyer, index) => {
        if (blobs[index]) blobMap[flyer.id] = blobs[index];
      });
      generatedBlobsRef.current = blobMap;
      setFlyers((prev) =>
        prev.map((flyer) => ({
          ...flyer,
          generatedBlob: blobMap[flyer.id] || flyer.generatedBlob || null,
        }))
      );
    } finally {
      setIsGenerating(false);
      setSendProceed(true);
    }
  };

  const handleSubmitCampaign = (recipients) => {
    const payload = new FormData();
    payload.append("channel", selectedChannel);
    recipients.forEach((recipient, index) => {
      payload.append(`recipients[${index}]`, recipient);
    });
    flyers.forEach((flyer, index) => {
      payload.append(`additionalInfo[${index}]`, flyer.details?.additionalInfo || "");
      const blob = generatedBlobsRef.current[flyer.id] || flyer.generatedBlob;
      const generatedFile =
        blob &&
        new File([blob], `${flyer.title || `event-flyer-${index + 1}`}.png`, {
          type: "image/png",
        });
      const file = generatedFile || flyer.file;
      if (file) payload.append(`images[${index}]`, file);
    });
    createCampaign(payload, {
      onSuccess: () => {
        SuccessToast("Campaign sent successfully!");
        setIsFlayerFee(false);
        setSendInvitationModal(false);
        setIsSuccess(true);
      },
      onError: (error) =>
        ErrorToast(
          error?.response?.data?.message ||
            "Failed to send campaign. Please try again."
        ),
    });
  };

  const labelClass = "mb-1.5 block text-[13px] font-semibold text-[#30343b]";
  const fieldClass = "w-full rounded-xl border border-[#d5dae2] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#17176f] focus:ring-2 focus:ring-[#17176f]/10";

  return <main className="min-h-screen bg-white px-5 py-5 text-[#171923] md:px-8">
    <header className="flex items-start justify-between border-b border-slate-100 pb-4">
      <div><h1 className="text-2xl font-bold">Add Custom Flyer</h1><p className="mt-1 text-xs text-slate-500">Design your flyer, select up to 3 flyers, and invite guests.</p></div>
      <button type="button" aria-label="Close" onClick={() => navigate(-1)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><FiX /></button>
    </header>

    <section className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="mb-2 flex items-start justify-between gap-4">
        <div><h2 className="text-sm font-bold">Selected Flyers ({flyers.length}/3)</h2><p className="text-xs text-slate-500">Select 1 to 3 flyers. Click a flyer to edit its details independently.</p></div>
        <button type="button" onClick={addFlyer} disabled={flyers.length >= 3} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#17176f] px-3 py-2 text-xs font-semibold text-[#17176f] hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"><FiPlus /> Add Flyer</button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {flyers.map((flyer, index) => {
          const isReady = createFlyerSchema.isValidSync(flyer.details || emptyFlyerDetails());
          return (
            <button type="button" key={flyer.id} onClick={() => selectFlyer(flyer)} className={`relative flex min-w-0 items-center gap-3 rounded-xl border bg-white p-2.5 pr-9 text-left transition ${activeFlyerId === flyer.id ? "border-[#17176f] ring-1 ring-[#17176f]" : "border-slate-200 hover:border-slate-400"}`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-400">{flyer.image ? <img src={flyer.image} alt="" className="h-full w-full object-cover" /> : <FiUpload />}</span>
              <span className="min-w-0"><span className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-500">Flyer {index + 1}<span className="rounded bg-purple-50 px-1.5 py-0.5 normal-case text-purple-700">{flyer.file ? "Custom" : "Template"}</span></span><span className="mt-0.5 block truncate text-xs font-semibold">{flyer.title}</span><span className={`text-[10px] ${isReady ? "text-emerald-600 font-medium" : "text-slate-500"}`}>{isReady ? "Ready to send" : "Details pending"}</span></span>
              {flyers.length > 1 && <span role="button" aria-label={`Remove flyer ${index + 1}`} onClick={(event) => { event.stopPropagation(); removeFlyer(flyer.id); }} className="absolute right-2 top-2 rounded-full bg-slate-100 p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"><FiX size={12} /></span>}
            </button>
          );
        })}
      </div>
    </section>

    <div className="mt-5 grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(360px,1fr)]">
      <section className="min-w-0 space-y-4">
        <div className="border-b border-slate-100 pb-2"><h2 className="text-lg font-bold">Event Details</h2><p className="text-xs text-slate-500">Fill in the details below to update your card preview in real time.</p></div>
        <div><label className={labelClass}>Event Type <span className="text-red-500">*</span></label><FilterSelectableField label="" placeholder="Select event type" options={eventTypes} value={values.eventType} isMulti={false} onChange={(option) => { setFieldValue("eventType", [option]); setFieldTouched("eventType", true, false); }} />{touched.eventType && errors.eventType && <p className="mt-1 text-xs text-red-600">{errors.eventType}</p>}</div>
        <div><label className={labelClass}>Event Title <span className="text-red-500">*</span></label><InputField label="" text="eventTitle" placeholder="Enter event title" type="text" id="eventTitle" name="eventTitle" maxLength={100} value={values.eventTitle} onChange={handleChange} onBlur={handleBlur} error={errors.eventTitle} touched={touched.eventTitle} autoComplete="off" /></div>
        <div className="grid gap-3 md:grid-cols-3">
          <div><label className={labelClass}>Event Date <span className="text-red-500">*</span></label><input aria-label="Event Date" type="date" min={tomorrow.toISOString().slice(0, 10)} value={values.eventDate instanceof Date ? values.eventDate.toISOString().slice(0, 10) : values.eventDate || ""} onChange={(event) => { setFieldValue("eventDate", event.target.value ? new Date(`${event.target.value}T12:00:00`) : null); setFieldTouched("eventDate", true, false); }} className={fieldClass} />{touched.eventDate && errors.eventDate && <p className="mt-1 text-xs text-red-600">{errors.eventDate}</p>}</div>
          <div><label className={labelClass}>Start Time <span className="text-red-500">*</span></label><TimePickerField label="Select time" value={values.startTime} onChange={(time) => { setFieldValue("startTime", time); setFieldTouched("startTime", true, false); setOpenField(null); }} open={openField === "start"} onOpen={() => setOpenField(openField === "start" ? null : "start")} position="-left-4" />{touched.startTime && errors.startTime && <p className="mt-1 text-xs text-red-600">{errors.startTime}</p>}</div>
          <div><label className={labelClass}>End Time <span className="text-red-500">*</span></label><TimePickerField label="Select time" value={values.endTime} onChange={(time) => { setFieldValue("endTime", time); setFieldTouched("endTime", true, false); setOpenField(null); }} open={openField === "end"} onOpen={() => setOpenField(openField === "end" ? null : "end")} position="-right-6" />{touched.endTime && errors.endTime && <p className="mt-1 text-xs text-red-600">{errors.endTime}</p>}</div>
        </div>
        <div><h3 className="mb-2 text-sm font-bold">Location</h3><label className={labelClass}>Address <span className="text-red-500">*</span></label><textarea id="event_address" name="address" rows={2} maxLength={200} placeholder="Enter event address" value={values.address} onChange={handleChange} onBlur={handleBlur} className={`${fieldClass} resize-y`} />{touched.address && errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}</div>
        <div className="rounded-xl border border-slate-100 p-3"><RichTextEditor value={values.additionalInfo} onChange={(value) => setFieldValue("additionalInfo", value)} /></div>
      </section>

      <aside className="min-w-0">
        <div className="mb-2"><h2 className="text-lg font-bold">Card Preview</h2><p className="text-xs text-slate-500">Live flyer with your event details</p></div>
        <div className="flex min-h-[430px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-5"><FlyerCard formData={values} image={activeFlyer?.image} flyerRef={flyerRef} /></div>
        <div className="mt-3"><h3 className="mb-2 text-xs font-bold">Upload Custom Flyer Image</h3><button type="button" onClick={() => uploadRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); handleUpload(event.dataTransfer.files?.[0]); }} className="flex min-h-[82px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-3 text-center hover:border-[#17176f] hover:bg-indigo-50/30"><FiUpload className="mb-1 text-slate-500" /><span className="text-xs font-medium text-slate-700">Drop flyer image here, or <span className="underline">browse</span></span><span className="mt-1 text-[10px] text-slate-500">Supports JPEG, PNG up to 10 MB</span></button><input ref={uploadRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(event) => { handleUpload(event.target.files?.[0]); event.target.value = ""; }} /></div>
      </aside>
    </div>

    <footer className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={() => navigate(-1)} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><button type="button" onClick={handleSaveAndSend} disabled={isGenerating || isSendingCampaign} className="rounded-xl bg-[#10105d] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1a1a7a] disabled:opacity-50">{isGenerating || isSendingCampaign ? "Please wait…" : flyers.length > 1 ? `Save & Send All (${flyers.length} Flyers)` : "Save & Send Invitation"}</button></footer>

    {/* Off-screen renders so html2canvas can capture all flyers in one submit */}
    <div aria-hidden="true" className="pointer-events-none fixed -left-[9999px] top-0">
      {flyers.map((flyer) =>
        flyer.id === activeFlyerId ? null : (
          <FlyerCard
            key={flyer.id}
            formData={flyer.details || emptyFlyerDetails()}
            image={flyer.image}
            flyerRef={(el) => {
              if (el) flyerCardRefs.current[flyer.id] = el;
              else delete flyerCardRefs.current[flyer.id];
            }}
          />
        )
      )}
    </div>

    {sendProceed && <ProceedFlayerModal onClose={() => setSendProceed(false)} onClick={() => { setSendProceed(false); setIsChannelModalOpen(true); }} />}
    <SelectChannelModal isOpen={isChannelModalOpen} defaultChannel={selectedChannel} onClose={() => setIsChannelModalOpen(false)} onSelect={(ch) => { setSelectedChannel(ch); setIsChannelModalOpen(false); setSendInvitationModal(true); }} />
    {sendInvitationModal && <SendInvitationModal channel={selectedChannel} onClose={() => setSendInvitationModal(false)} onProceed={(recipients) => { setPendingRecipients(recipients); setSendInvitationModal(false); setIsFlayerFee(true); }} />}
    {isFlayerFee && <FlayerFeeModal onClick={() => handleSubmitCampaign(pendingRecipients)} onClose={() => setIsFlayerFee(false)} isLoading={isSendingCampaign} />}
    {isSuccess && <AuthSuccessModal onClick={() => navigate("/app/flyers")} title="Invitation sent" description="your invitation sent to all guests" />}
  </main>;
};

export default CreateFlyer;
