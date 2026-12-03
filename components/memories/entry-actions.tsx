"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PencilIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteEntry, updateContentGratitudeEntry } from "@/lib/jar-entry/crud";
import { updateGratitudeEntryWithTags } from "@/lib/jar-entry/update-entry-with-tags";
import { createClient } from "@/lib/supabase/client";
import { useMemoryActionNotification } from "@/components/memories/action-notifications";
import type { HistoryTag } from "@/lib/jar-entry/history";

type Props = { id: string; content: string; tags: HistoryTag[] };

export default function EntryActions({ id, content, tags }: Props) {
  const router = useRouter();
  const notify = useMemoryActionNotification();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [draft, setDraft] = useState(content);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [editError, setEditError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [loadingEntryTags, setLoadingEntryTags] = useState(false);
  const [tagError, setTagError] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [originalTagIds, setOriginalTagIds] = useState<string[]>([]);

  // Read the current tags only when the user opens Edit. It is important not
  // to overwrite the saved tags if reading the relationships fails.
  useEffect(() => {
    if (!editing) return;
    let active = true;

    async function loadEntryTags() {
      setLoadingEntryTags(true);
      setTagError("");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tags_entry")
        .select("tag_id")
        .eq("entry_id", id);

      if (!active) return;
      if (error) {
        setTagError("We couldn't load this memory's tags. Close Edit and try again.");
      } else {
        const ids = (data ?? []).map((tag) => tag.tag_id);
        setSelectedTagIds(ids);
        setOriginalTagIds(ids);
      }
      setLoadingEntryTags(false);
    }

    loadEntryTags().catch(() => {
      if (active) {
        setTagError("We couldn't load this memory's tags. Close Edit and try again.");
        setLoadingEntryTags(false);
      }
    });
    return () => { active = false; };
  }, [editing, id]);

  const tagsChanged = [...selectedTagIds].sort().join("|") !==
    [...originalTagIds].sort().join("|");
  const hasChanges = draft.trim() !== content.trim() || tagsChanged;

  function toggleTag(tagId: string, checked: boolean) {
    setSelectedTagIds((current) => checked
      ? [...current.filter((item) => item !== tagId), tagId]
      : current.filter((item) => item !== tagId));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || saving || loadingEntryTags || tagError || !hasChanges) return;
    setEditError("");
    setSaving(true);
    const formData = new FormData();
    formData.set("id", id);
    formData.set("content", draft.trim());
    selectedTagIds.forEach((tagId) => formData.append("tags", tagId));

    try {
      // Preserve Daniel's existing content-only update path when the tag list
      // is unchanged. Use the atomic RPC only when tag assignments are edited.
      if (tagsChanged) {
        const result = await updateGratitudeEntryWithTags(formData);
        if (!result.ok) {
          setEditError(result.message);
          return;
        }
      } else {
        await updateContentGratitudeEntry(formData);
      }
      setEditing(false);
      notify({
        title: "Gratitude updated!",
        description: "Your changes have been saved to your jar.",
      });
      router.refresh();
    } catch {
      setEditError("We couldn't save your changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (removing) return;
    setDeleteError("");
    setRemoving(true);
    try {
      await deleteEntry(id);
      setDeleting(false);
      // This notification is rendered above the memory list, so it won't
      // disappear when the deleted card is removed by router.refresh().
      notify({
        title: "Gratitude deleted!",
        description: "Your memory has been removed from your jar.",
      });
      router.refresh();
    } catch {
      setDeleteError("We couldn't delete this memory. Please try again.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog
        open={editing}
        onOpenChange={(open) => {
          if (!saving) {
            setEditing(open);
            if (open) {
              setDraft(content);
              setSelectedTagIds([]);
              setOriginalTagIds([]);
              setLoadingEntryTags(true);
              setTagError("");
              setEditError("");
            }
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="secondary" type="button"><PencilIcon aria-hidden="true" /> Edit</Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit your gratitude</DialogTitle>
            <DialogDescription>Update this memory and its tags, then save your changes.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <label htmlFor={`entry-content-${id}`} className="block text-sm font-medium">Gratitude entry</label>
            <textarea
              id={`entry-content-${id}`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={5}
              required
              disabled={saving}
              className="w-full resize-y rounded-lg border border-[#D5DDD5] bg-white p-3 text-jar-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-jar-sage"
            />

            <fieldset disabled={saving || loadingEntryTags || !!tagError} className="space-y-3">
              <legend className="text-sm font-semibold">
                Choose tags <span className="font-normal">(optional)</span>
              </legend>
              {loadingEntryTags && <p className="text-sm text-jar-gray">Loading tags...</p>}
              {tagError && <p role="alert" className="text-sm text-red-700">{tagError}</p>}
              {!loadingEntryTags && !tagError && tags.length === 0 && (
                <p className="text-sm text-jar-gray">No tags are available yet.</p>
              )}
              {!loadingEntryTags && !tagError && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <label key={tag.id} className="cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTagIds.includes(tag.id)}
                        onChange={(event) => toggleTag(tag.id, event.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="inline-flex min-h-9 items-center rounded-full border border-[#E1E4E1] bg-[#F8F9F8] px-4 py-2 text-sm text-jar-charcoal transition-colors peer-checked:border-[#FFD0C3] peer-checked:bg-[#FFDCD2] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-jar-sage">
                        {tag.name ?? "Unnamed tag"}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
            {editError && <p role="alert" className="text-sm text-red-700">{editError}</p>}
            <DialogFooter>
              <DialogClose asChild><Button variant="outline" type="button" disabled={saving}>Cancel</Button></DialogClose>
              <Button
                type="submit"
                disabled={saving || loadingEntryTags || !!tagError || !draft.trim() || !hasChanges}
                className="bg-jar-sage text-white hover:bg-jar-sage-hover"
              >
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting} onOpenChange={(open) => { if (!removing) { setDeleting(open); setDeleteError(""); } }}>
        <DialogTrigger asChild>
          <Button type="button" variant="destructive"><TrashIcon aria-hidden="true" /> Delete</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this memory?</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          {deleteError && <p role="alert" className="text-sm text-red-700">{deleteError}</p>}
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" type="button" disabled={removing}>Cancel</Button></DialogClose>
            <Button variant="destructive" type="button" onClick={remove} disabled={removing}>
              {removing ? "Deleting..." : "Delete memory"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function MemoryDate({ value }: { value: string }) {
  const date = new Date(value);
  const [label, setLabel] = useState(() =>
    date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })
  );
  useEffect(() => {
    setLabel(new Date(value).toLocaleDateString("en-US", { dateStyle: "long" }));
  }, [value]);
  return <time dateTime={value}>{label}</time>;
}
