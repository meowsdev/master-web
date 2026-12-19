'use client';

import { useEffect, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { adminService } from '@/services/admin.service';
import { AdminGroup, catalogAdminService } from '@/services/catalog-admin.service';
import type { ServiceKind } from '@/types/catalog.types';
import { useAction } from './panels/ServiceContentEditor';

const inputClass = 'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[15px] font-medium text-ink outline-none focus:border-primary';

/*
 * The one right-hand panel for adding a category and for editing one (the same fields both times): its name, an optional
 * Bangla name, and its icon, an image uploaded from the computer. The picture is uploaded the moment it is
 * chosen, and saved with the category on Save.
 */
export function CategoryFormDialog({
  group,
  kind,
  onClose,
  onSaved,
}: {
  /** The category being edited; leave out to add a new one. */
  group?: AdminGroup;
  /**
   * The tab the admin had open (docs/digital-service.md): a new category joins that tab, and so does every main
   * service made inside it. Left out, or editing, the category keeps the tab it already has.
   */
  kind?: ServiceKind;
  onClose: () => void;
  onSaved?: (name: string) => void;
}) {
  const t = useT();
  const isEdit = Boolean(group);
  const [name, setName] = useState(group?.name ?? '');
  const [nameBn, setNameBn] = useState(group?.nameBn ?? '');
  const [iconUrl, setIconUrl] = useState<string | null>(group?.iconUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);

  const save = useAction(
    () => {
      const body = {
        name: name.trim(),
        ...(nameBn.trim() ? { nameBn: nameBn.trim() } : {}),
        ...(iconUrl ? { iconUrl } : {}),
      };
      return group ? catalogAdminService.updateGroup(group.id, body) : catalogAdminService.createGroup({ ...body, ...(kind ? { kind } : {}) });
    },
    isEdit ? t('Category updated') : t('Category added'),
  );

  // Escape closes it, like any dialog.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pickIcon = async (file: File) => {
    // Shrunk in the browser before upload (services/admin.service → shrinkImageFile), like the profile photo,
    // so a big picture is stored small and still sharp.
    if (file.size > 20 * 1024 * 1024) {
      toast.error(translate('The picture cannot be larger than 20MB'));
      return;
    }
    setIsUploading(true);
    try {
      setIconUrl(await adminService.uploadServicePicture(file));
    } catch {
      toast.error(translate('The icon was not uploaded, try again'));
    } finally {
      setIsUploading(false);
    }
  };

  const canSave = name.trim().length > 0 && !isUploading && !save.isPending;

  return (
    <SidePanelShell title={isEdit ? t('Edit category') : t('Add category')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave) save.mutate(undefined, { onSuccess: () => { onSaved?.(name.trim()); onClose(); } });
        }}
        className="flex flex-col gap-[16px] pb-[24px] text-ink"
      >
        {/* The icon is changed exactly like a profile photo: press the circle, pick a picture, it uploads at once. */}
        <div className="flex flex-col items-center gap-[8px]">
          <ProfilePhoto photoUrl={iconUrl} onPick={(file) => void pickIcon(file)} isUploading={isUploading} label={t('Choose category icon')} isLogo />
          <span className="text-[13px] font-medium text-muted">
            {isUploading ? t('Uploading...') : iconUrl ? t('Tap the picture to change it') : t('Choose an icon (JPG, PNG, WEBP)')}
          </span>
        </div>

        <input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder={t('Category name')} className={inputClass} />
        <input value={nameBn} onChange={(event) => setNameBn(event.target.value)} maxLength={150} placeholder={t('Bengali name (optional)')} className={inputClass} />

        <button
          type="submit"
          disabled={!canSave}
          className="mx-auto mt-[12px] block h-[40px] w-fit min-w-[220px] cursor-pointer rounded-[10px] border border-chip bg-white px-[24px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint"
        >
          {save.isPending ? t('Saving...') : t('Save')}
        </button>
      </form>
    </SidePanelShell>
  );
}
