import { Field, SelectField, TextArea } from "./ui";

const chunkHint =
  "Paste the text. A blank line starts a new chunk. A paragraph longer than about 500 characters is split on a word boundary. There is no file upload.";

export function DocumentFields({
  title = "",
  body = "",
  collectionId = "",
  collections,
  id,
  owners,
  userId = "",
}: {
  title?: string;
  body?: string;
  collectionId?: string;
  collections: { id: string; name: string }[];
  id?: string;
  owners?: { id: string; label: string }[];
  userId?: string;
}) {
  return (
    <>
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <Field label="Title" name="title" defaultValue={title} required />
      {owners ? (
        <SelectField
          label="Author"
          name="userId"
          defaultValue={userId}
          required
          options={owners.map((owner) => ({ value: owner.id, label: owner.label }))}
        />
      ) : null}
      <SelectField
        label="Collection"
        name="collectionId"
        defaultValue={collectionId}
        options={[{ value: "", label: "Unfiled" }, ...collections.map((item) => ({ value: item.id, label: item.name }))]}
      />
      <TextArea label="Text" name="body" defaultValue={body} required rows={14} hint={chunkHint} />
    </>
  );
}
