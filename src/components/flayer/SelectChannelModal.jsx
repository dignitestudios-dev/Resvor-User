/* eslint-disable react/prop-types */
import { useState } from "react";
import { RxCross2 } from "react-icons/rx";
import { FiMail, FiMessageSquare } from "react-icons/fi";
import Button from "../global/Button";

const CHANNELS = [
  {
    id: "email",
    label: "Email",
    description: "Send flyer invitation directly to guest email addresses.",
    icon: FiMail,
  },
  {
    id: "sms",
    label: "SMS",
    description: "Send flyer invitation via text message to phone numbers.",
    icon: FiMessageSquare,
  },
];

const SelectChannelModal = ({
  isOpen = true,
  defaultChannel = "email",
  onClose,
  onSelect,
}) => {
  const [selected, setSelected] = useState(defaultChannel);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#0A150F80] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[16px] w-[460px] max-w-full overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center px-6 pt-5 pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-[20px] font-bold text-[#181818]">
              Choose Delivery Method
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Select how you would like to send this invitation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-gray-500 hover:text-gray-800 transition p-1"
            aria-label="Close"
          >
            <RxCross2 className="text-[22px]" />
          </button>
        </div>

        {/* Options */}
        <div className="px-6 py-5 space-y-3">
          {CHANNELS.map((channel) => {
            const Icon = channel.icon;
            const isSelected = selected === channel.id;
            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => setSelected(channel.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? "border-[#0B0E52] bg-blue-50/60 ring-1 ring-[#0B0E52]"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? "bg-[#0B0E52] text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <Icon size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#181818]">
                    {channel.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {channel.description}
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    isSelected ? "border-[#0B0E52]" : "border-gray-300"
                  }`}
                >
                  {isSelected && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0B0E52]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition cursor-pointer"
          >
            Cancel
          </button>
          <div className="w-[150px]">
            <Button
              text="Continue"
              type="button"
              onClick={() => onSelect(selected)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectChannelModal;
