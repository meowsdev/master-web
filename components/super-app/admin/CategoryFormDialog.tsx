'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, ImageAdd01Icon } from '@hugeicons/core-free-icons';
import { adminService } from '@/services/admin.service';
import { AdminGroup, catalogAdminService } from '@/services/catalog-admin.service';
import { useAction } from './panels/ServiceContentEditor';

const inputClass = 'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[15px] font-medium text-ink outline-none focus:border-primary';

/*
 * The one box for adding a category and for editing one (the same fields both times): its name, an optional
 * Bangla name, and its icon, an image uploaded from the computer. The picture is uploaded the moment it is
 * chosen, and saved with the category on Save.
 */
export function CategoryFormDialog({
  group,
  onClose,
  onSaved,
}: {
  /** The category being edited; leave out to add a new one. */
  group?: AdminGroup;
  onClose: () => void;
  onSaved?: (name: string) => void;
}) {
  const isEdit = Boolean(group);
  const [name, setName] = useState(group?.name ?? '');
  const [nameBn, setNameBn] = useState(group?.nameBn ?? '');
  const [iconUrl, setIconUrl] = useState<string | null>(group?.iconUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const save = useAction(
    () => {
      const body = {
        name: name.trim(),
        ...(nameBn.trim() ? { nameBn: nameBn.trim() } : {}),
        ...(iconUrl ? { iconUrl } : {}),
      };
      return group ? catalogAdminService.updateGroup(group.id, body) : catalogAdminService.createGroup(body);
    },
    isEdit ? 'Category updated' : 'Category added',
  );

  // Escape closes it, like any dialog.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pickIcon = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('ছবি 5MB-এর বেশি হতে পারবে না');
      return;
    }
    setIsUploading(true);
    try {
      setIconUrl(await adminService.uploadServicePicture(file));
    } catch {
      toast.error('Icon upload হয়নি, আবার চেষ্টা করুন');
    } finally {
      setIsUploading(false);
    }
  };

  const canSave = name.trim().length > 0 && !isUploading && !save.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-[16px]" onClick={onClose}>
      <form
        role="dialog"
        aria-label={isEdit ? 'Edit category' : 'Add category'}
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave) save.mutate(undefined, { onSuccess: () => { onSaved?.(name.trim()); onClose(); } });
        }}
        className="flex w-full max-w-[400px] flex-col gap-[16px] rounded-[16px] bg-white p-[20px] text-ink shadow-lg"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-semibold">{isEdit ? 'Edit category' : 'Add category'}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-[32px] cursor-pointer items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
            <HugeiconsIcon icon={Cancel01Icon} size={18} />
          </button>
        </div>

        {/* The icon: press to choose an image; it shows here as soon as it is uploaded. */}
        <div className="flex items-center gap-[14px]">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInput.current?.click()}
            aria-label="Choose category icon"
            className="flex size-[72px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[14px] border border-dashed border-chip bg-surface text-muted hover:border-primary disabled:cursor-wait"
          >
            {iconUrl ? (
              <Image src={iconUrl} alt="Category icon" width={72} height={72} unoptimized className="size-full object-cover" />
            ) : (
              <HugeiconsIcon icon={ImageAdd01Icon} size={28} strokeWidth={1.6} />
            )}
          </button>
          <div className="flex flex-col gap-[4px]">
            <span className="text-[14px] font-semibold">Icon</span>
            <span className="text-[13px] font-medium text-muted">{isUploading ? 'Uploading...' : iconUrl ? 'ছবিতে চাপ দিয়ে বদলান' : 'ছবি বেছে নিন (JPG, PNG, WEBP; 5MB পর্যন্ত)'}</span>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void pickIcon(file);
            }}
          />
        </div>

        <input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Category নাম" className={inputClass} />
        <input value={nameBn} onChange={(event) => setNameBn(event.target.value)} maxLength={150} placeholder="বাংলা নাম (ঐচ্ছিক)" className={inputClass} />

        <div className="flex gap-[8px]">
          <button type="button" onClick={onClose} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip text-[14px] font-semibold hover:bg-surface">
            বাতিল
          </button>
          <button type="submit" disabled={!canSave} className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
            {save.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
