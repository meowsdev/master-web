'use client';

import { FormEvent, ReactNode, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Cancel01Icon, CameraAdd01Icon, Delete02Icon, PencilEdit02Icon, StarIcon } from '@hugeicons/core-free-icons';
import { AuthDrawerShell, AuthPrimaryButton } from '@/components/modals/auth/AuthDrawerShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { ChipRow } from '@/components/super-app/ChipRow';
import { CompanyInfoView, CompanyReviewCard, REVIEW_SOURCE_LABEL, useCompanyReviews } from '@/components/super-app/support/CompanyInfoView';
import { SupportAvatar } from '@/components/super-app/support/SupportAvatar';
import { CompanyShowcaseEditor } from './CompanyShowcaseEditor';
import { WelcomeBannerManager } from './WelcomeBannerManager';
import { adminService } from '@/services/admin.service';
import {
  COMPANY_PROFILE_QUERY_KEY,
  COMPANY_REVIEWS_QUERY_KEY,
  CompanyProfile,
  CompanyProfileInput,
  CompanyReview,
  CompanyReviewInput,
  ReviewSource,
  companyProfileService,
  companyReviewsService,
} from '@/services/company-profile.service';
import { CompanySocialLinks } from '@/components/super-app/support/CompanySocialLinks';
import { showcaseOf } from '@/lib/company-showcase';

import { LoadingState } from '@/components/ui/BrandLoader';
// Before the shrink (lib/image-compress): a camera photo of up to 20MB is made small before upload.
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

const errorMessage = (err: unknown, fallback: string) => {
  const apiMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(apiMessage) ? apiMessage[0] : apiMessage) || fallback;
};

const fieldClass =
  'w-full border-b border-line bg-transparent pb-[8px] text-[18px] tracking-[-0.36px] text-ink outline-none transition-colors placeholder:text-muted focus:border-primary';

const secondaryButtonClass =
  'flex h-[40px] shrink-0 cursor-pointer items-center justify-center gap-[6px] whitespace-nowrap rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50';

const roundIconClass = 'flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex w-full flex-col gap-[6px]">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

/*
 * The admin's company profile, in the same drawer as their own profile (switched by the building icon beside the
 * logo). Like My Profile it opens read-only: exactly what customers, technicians and providers see in their Support
 * drawer (info and store reviews). The pencil switches to editing: name, tagline and about save with Save; the logo
 * saves the moment it is chosen; store reviews are added, edited and removed one by one.
 */
export function CompanyProfileEditor({ onClose, headerAction, sideButtons }: { onClose: () => void; headerAction?: ReactNode; sideButtons: ReactNode }) {
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const { data, isLoading, isError } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get });

  const modeButton = (
    <button
      type="button"
      onClick={() => setMode(mode === 'view' ? 'edit' : 'view')}
      aria-label={mode === 'view' ? 'Edit company profile' : 'Back to preview'}
      title={mode === 'view' ? 'Edit company profile' : 'Preview'}
      className={`flex size-[40px] cursor-pointer items-center justify-center rounded-full transition-colors ${
        mode === 'view' ? 'bg-secondary/40 text-primary hover:bg-secondary' : 'bg-surface text-ink hover:bg-line'
      }`}
    >
      <HugeiconsIcon icon={mode === 'view' ? PencilEdit02Icon : Cancel01Icon} size={20} strokeWidth={1.8} />
    </button>
  );

  return (
    <AuthDrawerShell
      title={mode === 'view' ? 'Company Profile' : 'Edit Company Profile'}
      onClose={onClose}
      headerAction={headerAction}
      avatar={
        <CompanyLogoRow
          logoUrl={data?.logoUrl ?? null}
          canChange={Boolean(data) && mode === 'edit'}
          sideButtons={
            <>
              {data && modeButton}
              {sideButtons}
              {/* The preview shows the social icons where members see them: down the right side. */}
              {data && mode === 'view' && <CompanySocialLinks social={showcaseOf(data.showcase).social} />}
            </>
          }
        />
      }
    >
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">Company profile could not be loaded. Try again later.</p>}
      {data && mode === 'view' && (
        <div className="flex w-full flex-col gap-[16px]">
          <p className="rounded-[10px] bg-secondary/40 px-[12px] py-[8px] text-center text-[13px] font-medium text-ink">
            Customers, technicians and providers see this in their Support chat.
          </p>
          <CompanyInfoView profile={data} />
        </div>
      )}
      {data && mode === 'edit' && (
        <>
          {/* Keyed by the saved time, so the form starts from the newest saved values. */}
          <CompanyProfileForm key={data.updatedAt ?? 'new'} profile={data} />
          {/* Keyed by the saved sections only, so saving the name or logo never wipes unsaved section edits. */}
          <CompanyShowcaseEditor key={JSON.stringify(data.showcase ?? null)} profile={data} />
          <CompanyReviewsManager />
          <WelcomeBannerManager />
        </>
      )}
    </AuthDrawerShell>
  );
}

function useSaveCompanyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CompanyProfileInput) => companyProfileService.update(input),
    onSuccess: (saved) => queryClient.setQueryData(COMPANY_PROFILE_QUERY_KEY, saved),
  });
}

function CompanyLogoRow({ logoUrl, canChange, sideButtons }: { logoUrl: string | null; canChange: boolean; sideButtons: ReactNode }) {
  const [isUploading, setIsUploading] = useState(false);
  const save = useSaveCompanyProfile();

  const changeLogo = async (file: File) => {
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('ছবি 20MB-এর বেশি হতে পারবে না');
      return;
    }
    setIsUploading(true);
    try {
      const url = await adminService.uploadServicePicture(file);
      await save.mutateAsync({ logoUrl: url });
      toast.success('Company logo updated');
    } catch (err) {
      toast.error(errorMessage(err, 'Company logo could not be updated'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    // The logo in the middle column, the round buttons (mode, sound, social links) in the right one. A grid, not an
    // absolute column: with the social links the column is taller than the logo, and the row grows with it instead of
    // running over the note below.
    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start">
      <div className="col-start-2">
        <ProfilePhoto photoUrl={logoUrl} onPick={canChange ? (file) => void changeLogo(file) : undefined} isUploading={isUploading} label="Change company logo" isLogo />
      </div>
      <div className="flex flex-col items-end gap-[10px] justify-self-end">{sideButtons}</div>
    </div>
  );
}

function CompanyProfileForm({ profile }: { profile: CompanyProfile }) {
  const [name, setName] = useState(profile.name ?? '');
  const [tagline, setTagline] = useState(profile.tagline ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const save = useSaveCompanyProfile();

  const isChanged = name !== (profile.name ?? '') || tagline !== (profile.tagline ?? '') || bio !== (profile.bio ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(
      { name, tagline, bio },
      {
        onSuccess: () => toast.success('Company profile saved'),
        onError: (err) => toast.error(errorMessage(err, 'Company profile could not be saved')),
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col items-center gap-[32px]">
      <Field label="Company name">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. Super Service Ltd." className={fieldClass} />
      </Field>
      <Field label="Tagline">
        <input value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={160} placeholder="One line under the name" className={fieldClass} />
      </Field>
      <Field label="About the company">
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={2000}
          rows={5}
          placeholder="Who you are, what you do, how support helps"
          className={`${fieldClass} resize-none`}
        />
        <span className="self-end text-[12px] font-medium text-muted">{bio.length}/2000</span>
      </Field>
      <AuthPrimaryButton disabled={!isChanged || save.isPending}>{save.isPending ? 'Saving...' : 'Save'}</AuthPrimaryButton>
    </form>
  );
}

/* ---------- Store reviews ---------- */

/** "Editing" holds the review being changed, 'new' while adding one, null when the form is closed. */
type ReviewEditing = CompanyReview | 'new' | null;

function CompanyReviewsManager() {
  const queryClient = useQueryClient();
  const { data: reviews = [], isLoading, isError } = useCompanyReviews();
  const [editing, setEditing] = useState<ReviewEditing>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: COMPANY_REVIEWS_QUERY_KEY });

  const remove = useMutation({
    mutationFn: (id: string) => companyReviewsService.remove(id),
    onSuccess: () => {
      toast.success('Review removed');
      void refresh();
    },
    onError: (err) => toast.error(errorMessage(err, 'Review could not be removed')),
  });

  const confirmRemove = (review: CompanyReview) => {
    if (window.confirm(`Remove ${review.reviewerName}'s review?`)) remove.mutate(review.id);
  };

  return (
    <section className="flex w-full flex-col gap-[12px] border-t border-line pt-[24px]">
      <div className="flex items-center justify-between gap-[8px]">
        <div className="flex flex-col">
          <h3 className="text-[16px] font-semibold text-ink">Store reviews</h3>
          <span className="text-[12px] font-medium text-muted">Copied from Google Play or the App Store</span>
        </div>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={secondaryButtonClass}>
            <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
            Add review
          </button>
        )}
      </div>

      {editing !== null && (
        <CompanyReviewForm
          key={editing === 'new' ? 'new' : editing.id}
          review={editing === 'new' ? null : editing}
          onDone={() => {
            setEditing(null);
            void refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {isLoading && <p className="text-[14px] font-medium text-muted">Loading reviews...</p>}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">Reviews could not be loaded.</p>}
      {!isLoading && !isError && reviews.length === 0 && editing === null && <p className="text-[14px] font-medium text-muted">No reviews yet. Add the first one.</p>}

      <ul className="flex flex-col gap-[8px]">
        {reviews.map((review) => (
          <CompanyReviewCard
            key={review.id}
            review={review}
            actions={
              <span className="flex shrink-0 items-center gap-[4px]">
                <button
                  type="button"
                  onClick={() => setEditing(review)}
                  aria-label={`Edit ${review.reviewerName}'s review`}
                  title="Edit"
                  className={`${roundIconClass} text-primary hover:bg-secondary/40`}
                >
                  <HugeiconsIcon icon={PencilEdit02Icon} size={16} strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  disabled={remove.isPending && remove.variables === review.id}
                  onClick={() => confirmRemove(review)}
                  aria-label={`Remove ${review.reviewerName}'s review`}
                  title="Remove"
                  className={`${roundIconClass} text-[#d64545] hover:bg-[#fdecec]`}
                >
                  <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} />
                </button>
              </span>
            }
          />
        ))}
      </ul>
    </section>
  );
}

const SOURCE_CHIPS: ReadonlyArray<{ id: ReviewSource; label: string }> = [
  { id: 'PLAY_STORE', label: REVIEW_SOURCE_LABEL.PLAY_STORE },
  { id: 'APP_STORE', label: REVIEW_SOURCE_LABEL.APP_STORE },
];

/** Today as yyyy-mm-dd in the viewer's own time zone (a date input's value). */
const todayInputValue = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

function CompanyReviewForm({ review, onDone, onCancel }: { review: CompanyReview | null; onDone: () => void; onCancel: () => void }) {
  const [reviewerName, setReviewerName] = useState(review?.reviewerName ?? '');
  const [photoUrl, setPhotoUrl] = useState(review?.reviewerPhotoUrl ?? '');
  const [rating, setRating] = useState(review?.rating ?? 5);
  const [text, setText] = useState(review?.text ?? '');
  const [source, setSource] = useState<ReviewSource>(review?.source ?? 'PLAY_STORE');
  const [reviewedAt, setReviewedAt] = useState(review ? review.reviewedAt.slice(0, 10) : todayInputValue());
  const [isUploading, setIsUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const save = useMutation({
    mutationFn: (input: CompanyReviewInput) => (review ? companyReviewsService.update(review.id, input) : companyReviewsService.create(input)),
    onSuccess: () => {
      toast.success(review ? 'Review updated' : 'Review added');
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err, 'Review could not be saved')),
  });

  const pickPhoto = async (file: File) => {
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('ছবি 20MB-এর বেশি হতে পারবে না');
      return;
    }
    setIsUploading(true);
    try {
      setPhotoUrl(await adminService.uploadServicePicture(file));
    } catch (err) {
      toast.error(errorMessage(err, 'Photo could not be uploaded'));
    } finally {
      setIsUploading(false);
    }
  };

  const canSave = reviewerName.trim().length > 0 && text.trim().length > 0 && reviewedAt.length > 0 && !isUploading && !save.isPending;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    save.mutate({ reviewerName: reviewerName.trim(), reviewerPhotoUrl: photoUrl, rating, text: text.trim(), source, reviewedAt });
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-[20px] rounded-[12px] border border-line bg-white p-[16px]">
      <div className="flex items-center gap-[12px]">
        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInput.current?.click()}
          aria-label="Reviewer photo"
          title="Reviewer photo"
          className="group relative size-[56px] shrink-0 cursor-pointer overflow-hidden rounded-full disabled:cursor-wait"
        >
          <SupportAvatar name={reviewerName || '?'} photo={photoUrl || null} sizeClass="size-[56px]" />
          <span
            className={`absolute inset-0 flex items-center justify-center bg-ink/45 text-white transition-opacity ${
              isUploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 pointer-coarse:bg-ink/25'
            }`}
          >
            {isUploading ? <span className="text-[10px] font-semibold">...</span> : <HugeiconsIcon icon={CameraAdd01Icon} size={20} strokeWidth={1.8} />}
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void pickPhoto(file);
          }}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <Field label="Reviewer name">
            <input value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} maxLength={80} placeholder="Name on the store" className={fieldClass} />
          </Field>
          {photoUrl && (
            <button type="button" onClick={() => setPhotoUrl('')} className="w-fit cursor-pointer text-[12px] font-semibold text-muted hover:text-ink">
              Remove photo
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-[6px]">
        <span className="text-[13px] font-semibold text-muted">Stars</span>
        <div className="flex items-center gap-[4px]" role="radiogroup" aria-label="Stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value > 1 ? 's' : ''}`}
              onClick={() => setRating(value)}
              className="cursor-pointer p-[2px] transition-transform hover:scale-110"
            >
              <HugeiconsIcon icon={StarIcon} size={26} strokeWidth={1.6} className={value <= rating ? 'fill-[#f5a524] text-[#f5a524]' : 'text-muted/50'} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[6px]">
        <span className="text-[13px] font-semibold text-muted">From</span>
        <ChipRow chips={SOURCE_CHIPS} activeId={source} onSelect={setSource} label="Review from" rowClassName="py-[2px]" />
      </div>

      <Field label="Review date">
        <input type="date" value={reviewedAt} max={todayInputValue()} onChange={(e) => setReviewedAt(e.target.value)} className={fieldClass} />
      </Field>

      <Field label="What they wrote">
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={4} placeholder="The review text" className={`${fieldClass} resize-none`} />
      </Field>

      <div className="flex items-center justify-end gap-[8px]">
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Cancel
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {save.isPending ? 'Saving...' : review ? 'Save review' : 'Add review'}
        </button>
      </div>
    </form>
  );
}
