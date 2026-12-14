/* eslint-disable react/prop-types */
import { useState, useEffect } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { useNavigate, useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { flyerData } from "../../static/MockData";
import { useFlyerHistory } from "../../hooks/queries/useQueries";
import { useTableQuery } from "../../hooks/useTableQuery";
import Pagination from "../../components/global/Pagination";
import { IoIosArrowForward } from "react-icons/io";
import { FiPlus } from "react-icons/fi";
import AddCustomFlyerModal from "../../components/flayer/AddCustomFlyerModal";
import SelectChannelModal from "../../components/flayer/SelectChannelModal";
import SendInvitationForm from "../../components/flayer/SendInvitationForm";
import ConfirmPopup from "../../components/flayer/ConfirmPopup";

// ── helpers ───────────────────────────────────────────────────────────────────

const formatDateLabel = (isoValue) => {
  if (!isoValue) return "—";
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
};

const formatTimeLabel = (isoValue) => {
  if (!isoValue) return "";
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return "";
  return d
    .toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\u202f/g, " ");
};

// ── History Table ─────────────────────────────────────────────────────────────

const FlyerHistoryTable = ({
  rows,
  isLoading,
  isFetching,
  page,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onRowClick,
}) => {
  if (isLoading && !rows.length) {
    return (
      <div className="flex justify-center items-center py-20 text-gray-500 font-medium">
        Loading history...
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="flex justify-center items-center py-20 text-gray-400 font-medium">
        No History Found
      </div>
    );
  }

  const statusConfig = (status) => {
    switch ((status || "").toUpperCase()) {
      case "DELIVERED":
      case "SUCCESS":
      case "SENT":
        return {
          label: "Sent",
          cls: "bg-[#E6F9F0] text-[#1A9E5C] border-[#1A9E5C]",
        };
      case "FAILED":
        return {
          label: "Failed",
          cls: "bg-[#FEE8E8] text-[#D93025] border-[#D93025]",
        };
      case "PENDING":
        return {
          label: "Pending",
          cls: "bg-[#FEF3E2] text-[#C87D0E] border-[#C87D0E]",
        };
      default:
        return {
          label: status
            ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
            : "-",
          cls: "bg-[#F0F0F0] text-[#555555] border-[#555555]",
        };
    }
  };

  return (
    <div className={`transition-opacity duration-200 ${isFetching ? "opacity-75" : "opacity-100"}`}>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="sticky top-0 z-10 ">
            <tr className="bg-[#E8E8FF] ">
              <th className="px-4 py-5 text-left text-nowrap">Flyer</th>
              <th className="px-4 py-5 text-left text-nowrap">Campaign Type</th>
              <th className="px-4 py-5 text-left text-nowrap">Sent At</th>
              <th className="px-4 py-5 text-left text-nowrap">Recipients</th>
              <th className="px-4 py-5 text-left text-nowrap">Status</th>
              <th className="px-4 py-5 text-center text-nowrap">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const st = statusConfig(row.status);
              const recipientsCount = row.totalRecipients || 0;

              return (
                <tr
                  key={row._id || idx}
                  onClick={() => onRowClick(row._id)}
                  className="border-b border-[#D4D4D4] cursor-pointer hover:bg-gray-50 transition-all"
                >
                  <td className="px-4 py-6">
                    <div className="w-12 h-12 rounded-lg overflow-hidden border bg-gray-50 flex items-center justify-center flex-shrink-0">
                      {row.imageUrl ? (
                        <img src={row.imageUrl} alt="flyer" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-6 h-6 text-gray-300 flex items-center justify-center text-[10px]">N/A</div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-6 font-semibold text-gray-800 capitalize">
                    {row.channel || "Email"} Campaign
                  </td>
                  <td className="px-4 py-6 text-gray-500 text-sm">
                    {row.sentDate}
                  </td>
                  <td className="px-4 py-6 text-gray-700 font-medium">
                    {recipientsCount} recipient{recipientsCount !== 1 ? "s" : ""}
                  </td>
                  <td className="px-4 py-6">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${st.cls}`}>
                      {st.label}
                    </span>
                  </td>
                  <td className="px-4 py-6 text-nowrap">
                    <div className="flex justify-center items-center cursor-pointer">
                      <IoIosArrowForward size={24} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalItems}
        itemsPerPage={itemsPerPage}
        onPageChange={onPageChange}
        isLoading={isFetching}
      />
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const Flyers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const { query, setPage, updateQuery } = useTableQuery({
    defaultValues: {
      tab: location.state?.tab || "flyers",
      page: 1,
    },
  });

  const activeTab = query.tab === "history" ? "history" : "flyers";

  // Custom flyer & campaign modals state
  const [isAddCustomFlyerOpen, setIsAddCustomFlyerOpen] = useState(false);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState("email");
  const [isSendInvitationOpen, setIsSendInvitationOpen] = useState(false);
  const [isConfirmPopupOpen, setIsConfirmPopupOpen] = useState(false);
  const [customFlyerFile, setCustomFlyerFile] = useState(null);

  useEffect(() => {
    if (location.state?.tab) {
      updateQuery({ tab: location.state.tab }, { resetPage: true });
    }
  }, [location.state, updateQuery]);

  // Step 3: When flyer is picked, close upload modal and ask email or sms channel
  const handleAddFlyerFile = (file) => {
    setCustomFlyerFile(file);
    setIsAddCustomFlyerOpen(false);
    setIsChannelModalOpen(true);
  };

  // Step 6: On success, close form and show ConfirmPopup, invalidate query
  const handleCampaignSuccess = () => {
    setIsSendInvitationOpen(false);
    setIsConfirmPopupOpen(true);
    queryClient.invalidateQueries({ queryKey: ["flyer-history"] });
  };

  const handleConfirmClose = () => {
    setIsConfirmPopupOpen(false);
    setCustomFlyerFile(null);
    updateQuery({ tab: "history", page: 1 });
  };

  const limit = 10;

  const { data: historyResponse, isLoading: isHistoryLoading, isFetching: isHistoryFetching } =
    useFlyerHistory(
      { page: query.page, limit },
      { enabled: activeTab === "history" },
    );

  const historyData = historyResponse?.data || [];
  const historyPagination = historyResponse?.pagination || {
    currentPage: query.page,
    totalPages: 1,
    totalItems: historyData.length,
    itemsPerPage: limit,
  };

  // Map raw API data to table rows
  const historyRows = historyData.map((item) => ({
    _id: item._id,
    channel: item.channel,
    imageUrl: item.image?.location || null,
    additionalInfo: item.additionalInfo,
    sentDate: formatDateLabel(item.sentAt),
    sentTime: formatTimeLabel(item.sentAt),
    totalRecipients: item.totalRecipients,
    status: item.status,
  }));

  return (
    <>
      {/* ── Header Banner ── */}
      <div className="flex items-center pt-[16px] pb-[18em] homeSectionImage">
        <div className="flex items-center justify-between w-full px-5 lg:px-40 gap-3 mt-3">
          {/* Title */}
          <div className="flex gap-1">
            <button type="button" onClick={() => navigate(-1)}>
              <FaArrowLeftLong color="white" size={20} />
            </button>
            <h2 className="text-white text-[32px] mt-0 font-semibold leading-[48px] capitalize">
              Campaign and Flyers
            </h2>
          </div>

          {/* Tab Toggle */}
          <div className="w-[280px] flex">
            <button
              className={`text-[12px] py-3 px-6 rounded-l-2xl w-full ${activeTab === "flyers"
                ? "bg-[#FFFFFF] text-[#222246]"
                : "bg-[#222246] text-white"
                }`}
              onClick={() => updateQuery({ tab: "flyers" }, { resetPage: true })}
            >
              Flyers
            </button>
            <button
              className={`text-[12px] py-3 px-6 rounded-r-2xl w-full ${activeTab === "history"
                ? "bg-[#FFFFFF] text-[#222246]"
                : "bg-[#222246] text-white"
                }`}
              onClick={() => updateQuery({ tab: "history" }, { resetPage: true })}
            >
              History
            </button>
          </div>
        </div>
      </div>

      {/* ── Content Card ── */}
      <div className="px-5 lg:px-40">
        <div
          className="mx-auto bg-white rounded-2xl -mt-[16em] min-h-[200px]"
          style={{ boxShadow: "0px 4px 30px 0px #00000026" }}
        >
          {activeTab === "flyers" ? (
            <div className="p-6">
              {/* Header Action Row */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 gap-4 border-b border-gray-100">
                <div>
                  <h3 className="text-[20px] font-bold text-[#202224]">
                    Select a Template or Upload Your Own
                  </h3>
                  <p className="text-[13px] text-gray-500 mt-0.5">
                    Pick from our curated templates or upload your custom flyer image
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/app/create-flyer")}
                  className="bg-gradient-to-l from-[#012C57] to-[#061523] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition flex items-center gap-2 cursor-pointer shadow-md shrink-0"
                >
                  <FiPlus className="text-lg" />
                  Add Custom Flyer
                </button>
              </div>

              {/* Flyers Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 pt-6 gap-5">
                {/* Custom Flyer Upload Tile */}
                <div
                  onClick={() => navigate("/app/create-flyer")}
                  className="space-y-2 cursor-pointer group"
                >
                  <div className="border-2 border-dashed border-[#012C57]/30 hover:border-[#012C57] bg-blue-50/20 hover:bg-blue-50/60 rounded-[10px] h-[273px] flex flex-col items-center justify-center text-center p-4 transition">
                    <div className="w-12 h-12 rounded-full bg-[#012C57] text-white flex items-center justify-center mb-3 group-hover:scale-110 transition shadow-sm">
                      <FiPlus className="text-2xl" />
                    </div>
                    <p className="text-[#012C57] font-semibold text-[14px]">
                      Add Custom Flyer
                    </p>
                    <p className="text-gray-400 text-[11px] mt-1">
                      Upload .jpeg, .jpg, .png
                    </p>
                  </div>
                  <p className="text-[#202224] text-center text-[15px] font-[600]">
                    Custom Flyer
                  </p>
                </div>

                {/* Predefined Templates */}
                {flyerData.map((item) => (
                  <div
                    onClick={() => navigate(`/app/create-flyer/${item.id}`)}
                    key={item.id}
                    className="space-y-2 cursor-pointer group"
                  >
                    <div className="border border-[#F4F4F4] rounded-[10px] overflow-hidden group-hover:shadow-md transition">
                      <img
                        src={item.image}
                        alt="flyer"
                        className="h-[273px] w-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <p className="text-[#202224] text-center text-[16px] font-[600]">
                      {item.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* ── History Table ── */
            <FlyerHistoryTable
              rows={historyRows}
              isLoading={isHistoryLoading}
              isFetching={isHistoryFetching}
              page={query.page}
              totalPages={historyPagination.totalPages || 1}
              totalItems={historyPagination.totalItems ?? historyRows.length}
              itemsPerPage={limit}
              onPageChange={setPage}
              onRowClick={(id) => navigate(`/app/campaign-detail/${id}`)}
            />
          )}
        </div>
      </div>

      {/* Step 2: Add Custom Flyer Modal */}
      <AddCustomFlyerModal
        isOpen={isAddCustomFlyerOpen}
        onClose={() => setIsAddCustomFlyerOpen(false)}
        onAdd={handleAddFlyerFile}
      />

      {/* Step 3.5: Ask Email or SMS before opening invitation form */}
      <SelectChannelModal
        isOpen={isChannelModalOpen}
        defaultChannel={selectedChannel}
        onClose={() => setIsChannelModalOpen(false)}
        onSelect={(ch) => {
          setSelectedChannel(ch);
          setIsChannelModalOpen(false);
          setIsSendInvitationOpen(true);
        }}
      />

      {/* Step 4 & 5: Send Invitation Form */}
      <SendInvitationForm
        isOpen={isSendInvitationOpen}
        channel={selectedChannel}
        onClose={() => setIsSendInvitationOpen(false)}
        flyerFile={customFlyerFile}
        onSuccess={handleCampaignSuccess}
      />

      {/* Step 6: Confirmation Success Popup */}
      <ConfirmPopup
        isOpen={isConfirmPopupOpen}
        onClose={handleConfirmClose}
        title="Invitation Sent"
        description="Your invitation has been sent successfully."
        buttonText="View Campaign History"
      />
    </>
  );
};

export default Flyers;
