import type { Metadata } from "next";

import { DetailList } from "@/components/patterns/misc";
import { Section } from "@/components/patterns/page-header";
import { pageTenant } from "@/components/shells/tenant-gate";
import { listDistricts, listRegions } from "@/features/places/api";
import { PLACES_ATTRIBUTION } from "@/features/places/schemas";
import { getPerson, getPersonDetails, getResidence } from "@/features/people/api";
import {
  EditContactDialog,
  EditDetailsDialog,
  EditIdentityDialog,
} from "@/features/people/components/person-profile-dialogs";
import { EditResidenceDialog } from "@/features/people/components/person-residence-dialog";
import { ResidenceMapDialog } from "@/features/people/components/residence-map-dialog";
import { ageOn, formatPhoneDisplay, genderLabel } from "@/features/people/person-display";
import { precisionLabel, residencePlace } from "@/features/people/residence";
import { todayUtc } from "@/features/people/schemas";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { can } from "@/server/shell-context";

export const metadata: Metadata = { title: "Personal details" };

function NotRecorded() {
  return <span className="text-muted-foreground">Not recorded</span>;
}

/**
 * Identity and contact (`person.read`, edited with `person.update`) and
 * personal details (`person_detail.read`, edited with `person_detail.update`).
 * Each section is edited on its own (MP-1). Residence (`residence.read`,
 * edited with `residence.update`) has its own section (MP-2).
 */
export default async function PersonDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; personId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const result = await pageTenant(params);
  if (!result.ok) return result.gate;
  const { caller, orgSlug } = result.tenant;
  const { personId } = await params;
  // "Set exact location" on the member map opens the pin dialog here.
  const openPin = (await searchParams).residence === "pin";
  const canReadDetails = can(caller, "person_detail.read");
  const canReadResidence = can(caller, "residence.read");
  const canEditResidence = canReadResidence && can(caller, "residence.update");
  const [person, details, residence, regions, districts] = await Promise.all([
    getPerson(personId),
    canReadDetails ? getPersonDetails(personId) : null,
    canReadResidence ? getResidence(personId) : null,
    canEditResidence ? listRegions() : null,
    canEditResidence ? listDistricts() : null,
  ]);
  if (!person.ok) return null; // the layout renders the failure
  const p = person.data;
  const canEdit = can(caller, "person.update");
  const canEditDetails = can(caller, "person_detail.update");
  const today = todayUtc();
  const scope = { orgSlug, organizationId: caller.organization.id, sessionId: caller.sessionId };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Section
        title="Name and identity"
        actions={canEdit ? <EditIdentityDialog orgSlug={orgSlug} person={p} /> : null}
      >
        <DetailList
          items={[
            { label: "Full name", value: p.fullName },
            { label: "First name", value: p.givenName ?? <NotRecorded /> },
            { label: "Middle name(s)", value: p.middleNames ?? <NotRecorded /> },
            { label: "Last name", value: p.familyName ?? <NotRecorded /> },
            { label: "Gender", value: genderLabel(p.gender) ?? <NotRecorded /> },
          ]}
        />
      </Section>

      <Section title="Contact" actions={canEdit ? <EditContactDialog orgSlug={orgSlug} person={p} /> : null}>
        <DetailList
          items={[
            {
              label: "Phone",
              value: p.phone ? (
                <a href={`tel:${p.phone.replace(/[^+0-9]/g, "")}`} className="text-primary hover:underline">
                  {formatPhoneDisplay(p.phone)}
                </a>
              ) : (
                <NotRecorded />
              ),
            },
            {
              label: "Alternate phone",
              value: p.alternatePhone ? (
                <a
                  href={`tel:${p.alternatePhone.replace(/[^+0-9]/g, "")}`}
                  className="text-primary hover:underline"
                >
                  {formatPhoneDisplay(p.alternatePhone)}
                </a>
              ) : (
                <NotRecorded />
              ),
            },
            {
              label: "Email",
              value: p.email ? (
                <a href={`mailto:${p.email}`} className="text-primary hover:underline">
                  {p.email}
                </a>
              ) : (
                <NotRecorded />
              ),
            },
          ]}
        />
      </Section>

      <Section
        title="Personal details"
        description="Date of birth, place of birth and nationality."
        actions={
          canEditDetails && details?.ok ? (
            <EditDetailsDialog orgSlug={orgSlug} personId={personId} details={details.data} />
          ) : null
        }
      >
        {!details ? (
          <p className="text-sm text-muted-foreground">Your access does not include personal details.</p>
        ) : !details.ok ? (
          <p className="text-sm text-muted-foreground">Personal details are not available right now.</p>
        ) : (
          <DetailList
            items={[
              {
                label: "Date of birth",
                value: details.data.dateOfBirth ? (
                  <>
                    {formatDate(details.data.dateOfBirth)}
                    <span className="text-muted-foreground">
                      {" "}
                      · {ageOn(details.data.dateOfBirth, today)} years
                    </span>
                  </>
                ) : (
                  <NotRecorded />
                ),
              },
              { label: "Place of birth", value: details.data.birthPlace ?? <NotRecorded /> },
              { label: "Nationality", value: countryName(details.data.nationality) ?? <NotRecorded /> },
            ]}
          />
        )}
      </Section>
      <Section
        title="Residence"
        description="Where the person lives, as precisely as they could say."
        actions={
          canEditResidence && residence?.ok && regions?.ok && districts?.ok ? (
            <div className="flex flex-wrap gap-2">
              <ResidenceMapDialog
                scope={scope}
                personId={personId}
                personName={p.fullName}
                residence={residence.data}
                autoOpen={openPin}
              />
              <EditResidenceDialog
                scope={scope}
                personId={personId}
                residence={residence.data}
                regions={regions.data.items}
                districts={districts.data.items}
              />
            </div>
          ) : null
        }
      >
        {!residence ? (
          <p className="text-sm text-muted-foreground">Your access does not include where people live.</p>
        ) : !residence.ok ? (
          <p className="text-sm text-muted-foreground">Residence is not available right now.</p>
        ) : (
          <>
            <DetailList
              items={[
                { label: "Lives in", value: residencePlace(residence.data) ?? <NotRecorded /> },
                { label: "House or street", value: residence.data.streetAddress ?? <NotRecorded /> },
                { label: "Landmark", value: residence.data.landmark ?? <NotRecorded /> },
                {
                  label: "How to get there",
                  value: residence.data.directions ? (
                    <span className="whitespace-pre-line">{residence.data.directions}</span>
                  ) : (
                    <NotRecorded />
                  ),
                },
                {
                  label: "Digital address",
                  value: residence.data.digitalAddress ? (
                    <span className="font-mono">{residence.data.digitalAddress}</span>
                  ) : (
                    <NotRecorded />
                  ),
                },
                { label: "Precision", value: precisionLabel(residence.data.precision) },
                {
                  label: "On the member map",
                  value: residence.data.mapHidden
                    ? "Hidden: counted in area totals only"
                    : residence.data.point
                      ? "Shown at the exact pin"
                      : residence.data.locality
                        ? "Shown at the centre of the locality (approximate)"
                        : "Not shown: no listed locality or pin",
                },
              ]}
            />
            {residence.data.locality ? (
              <p className="mt-3 text-xs text-muted-foreground">{PLACES_ATTRIBUTION}</p>
            ) : null}
          </>
        )}
      </Section>
    </div>
  );
}
