/** Award kind: certificate of participation or diploma for a place. */
export type AwardKind = "certificate" | "diploma";

/**
 * Domain model of a printable award document.
 * Lives in the entity so lower FSD layers (and widgets) can depend on it
 * without reaching into widget internals.
 */
export type AwardDocumentModel = {
  id: string;
  kind: AwardKind;
  athleteName: string;
  organization: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  categoryLabel: string;
  disciplineTitle: string;
  place: number;
  placeLabel: string;
};
