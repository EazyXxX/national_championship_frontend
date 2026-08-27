import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { mapGender, toApiGender } from "@/shared/lib/mapGender";
import type {
  CreateParticipantInput,
  ParticipantDto,
  UpdateParticipantInput,
} from "../model/types";

function mapParticipant(raw: ParticipantDto): ParticipantDto {
  return {
    ...raw,
    gender: mapGender(raw.gender),
  };
}

function toApiBody(input: CreateParticipantInput | UpdateParticipantInput) {
  const body: Record<string, unknown> = { ...input };
  if (input.gender !== undefined) {
    body.gender = toApiGender(input.gender);
  }
  return body;
}

export async function createParticipant(
  input: CreateParticipantInput,
): Promise<ParticipantDto> {
  const created = await apiFetch<ParticipantDto>(endpoints.participants.list, {
    method: "POST",
    body: toApiBody(input),
  });
  return mapParticipant(created);
}

export async function updateParticipant(
  id: string,
  input: UpdateParticipantInput,
): Promise<ParticipantDto> {
  const updated = await apiFetch<ParticipantDto>(
    endpoints.participants.byId(id),
    {
      method: "PATCH",
      body: toApiBody(input),
    },
  );
  return mapParticipant(updated);
}
