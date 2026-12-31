import React from "react";
import PropTypes from "prop-types";
import { Edit3, Plus ,GraduationCap} from "lucide-react";
import { SURFACE, MUTED, SECTION_TITLE, ICON_BTN } from "./ui";
import { CardBackdrop } from "../ui/CardBackdrop";

export default function EducationCard({ education = {}, onOpenEditModal, onEditProfile }) {
  const handleOpenEdit = onOpenEditModal || onEditProfile;

  const hasEducation = Boolean(education?.degree || education?.institution || education?.fieldOfStudy);

  const degree = education?.degree || "";
  const institution = education?.institution || "";
  const fieldOfStudy = education?.fieldOfStudy || "";
  const startYear = education?.startYear || "";
  const endYear = education?.endYear || "";
  const yearsDisplay =
    startYear || endYear
      ? `${startYear || ""} ${startYear && endYear ? "–" : ""} ${endYear || ""}`.trim()
      : "";

  return (
    <section className={`${SURFACE} relative overflow-hidden p-6`}>
      <CardBackdrop variant={2} />
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GraduationCap size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h2 className={SECTION_TITLE}>Education</h2>
        </div>
        {handleOpenEdit && (
          <button type="button" onClick={handleOpenEdit} className={ICON_BTN} title="Edit education" aria-label="Edit education">
            <Edit3 size={15} />
          </button>
        )}
      </div>

      {hasEducation ? (
        <div className="mt-4 border-l-2 border-emerald-500 pl-4 space-y-0.5">
          {degree && <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-50">{degree}</h3>}
          {institution && <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">{institution}</p>}
          {fieldOfStudy && <p className={`text-sm ${MUTED}`}>{fieldOfStudy}</p>}
          {yearsDisplay && <p className={`pt-1 text-sm tabular-nums ${MUTED}`}>{yearsDisplay}</p>}
        </div>
      ) : (
        <div className="mt-4 py-4 text-center">
          <p className={`text-sm ${MUTED}`}>No education details added yet.</p>
          {handleOpenEdit && (
            <button
              type="button"
              onClick={handleOpenEdit}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3.5 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 active:scale-[0.97] transition cursor-pointer"
            >
              <Plus size={15} />
              Add education
            </button>
          )}
        </div>
      )}
    </section>
  );
}

EducationCard.propTypes = {
  education: PropTypes.object,
  onOpenEditModal: PropTypes.func,
  onEditProfile: PropTypes.func,
};