import React from "react";
import PropTypes from "prop-types";
import { Edit3, Trophy, ShieldCheck } from "lucide-react";
import { SURFACE, FOCUS } from "./ui";

export default function ProfileHeader({
  user = {},
  userData,
  stats = {},
  onOpenEditModal,
  onEditProfile,
}) {
  const currentUser = userData || user || {};
  const handleOpenEdit = onOpenEditModal || onEditProfile;

  const fullName = `${currentUser.firstName || "User"} ${currentUser.lastName || ""}`.trim();
  const username = currentUser.username ? `@${currentUser.username}` : "@user";
  const rank = stats.rank || 1;

  const bannerImage =
    currentUser.banner ||
    "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=1600&auto=format&fit=crop";

  return (
    <section
      className={`${SURFACE} relative overflow-hidden min-h-[220px] sm:min-h-[250px] flex items-end`}
    >
      {/* Full-bleed background banner */}
      <img
        src={bannerImage}
        alt="Profile banner"
        className="absolute inset-0 h-full w-full object-cover object-center"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src =
            "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1600&auto=format&fit=crop";
        }}
      />

      {/* Contrast scrim so text & badges remain legible on any light/dark/colorful banner */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15"
        aria-hidden="true"
      />

      {/* Foreground content */}
      <div className="relative z-10 w-full px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        {/* Left: Avatar + Name & Meta directly to its right */}
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <div className="relative shrink-0">
            <div className="flex size-20 sm:size-24 items-center justify-center overflow-hidden rounded-full bg-slate-100 dark:bg-[#2a2a2f] ring-4 ring-white/90 shadow-xl">
              {currentUser.avatar ? (
                <img src={currentUser.avatar} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-3xl sm:text-4xl font-bold text-emerald-700 dark:text-emerald-400">
                  {(currentUser.firstName || "U").charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <span
              className="absolute bottom-1 right-1 size-4 rounded-full bg-emerald-500 ring-2 ring-white shadow-md"
              title="Active"
            />
          </div>

          <div className="min-w-0">
            <h1 className="break-words text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              {fullName}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <span className="font-mono text-zinc-100 bg-black/45 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/15 shadow-sm">
                {username}
              </span>

              <span className="inline-flex items-center gap-1.5 font-medium text-amber-300 bg-black/45 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/15 shadow-sm">
                <Trophy size={13} />#{rank} global
              </span>

              {currentUser.isVerified && (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300 bg-black/45 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/15 shadow-sm">
                  <ShieldCheck size={14} />
                  Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right edge: Edit profile button */}
        {handleOpenEdit && (
          <button
            type="button"
            onClick={handleOpenEdit}
            className={`shrink-0 self-start sm:self-end inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white bg-black/55 hover:bg-black/75 border border-white/25 backdrop-blur-md shadow-md active:scale-[0.97] transition cursor-pointer ${FOCUS}`}
          >
            <Edit3 size={15} />
            Edit profile
          </button>
        )}
      </div>
    </section>
  );
}

ProfileHeader.propTypes = {
  user: PropTypes.object,
  userData: PropTypes.object,
  stats: PropTypes.object,
  onOpenEditModal: PropTypes.func,
  onEditProfile: PropTypes.func,
};
