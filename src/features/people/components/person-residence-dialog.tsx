"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, MapPinIcon, SearchIcon, XIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

import {
  localityKindLabel,
  PLACES_ATTRIBUTION,
  type District,
  type Locality,
  type Region,
} from "../../places/schemas";
import { useLocalitySearch } from "../../places/use-locality-search";
import { updateResidenceAction } from "../actions";
import {
  residenceFormValues,
  residenceInputSchema,
  residencePatch,
  type Residence,
  type ResidenceInput,
} from "../residence";
import { SectionEditDialog, TextField } from "./person-profile-dialogs";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };
type Chosen = { id: string; name: string; kind: Locality["kind"]; districtCode: string; where: string };

/**
 * Where a person lives (MP-2), in layers the person may only partly know:
 * region and district, a locality from the list (or typed when missing),
 * then their own description. Choosing a locality fills district and region.
 */
export function EditResidenceDialog({
  scope,
  personId,
  residence,
  regions,
  districts,
}: {
  scope: Scope;
  personId: string;
  residence: Residence;
  regions: Region[];
  districts: District[];
}) {
  const defaults = residenceFormValues(residence);
  const form = useForm<ResidenceInput>({ resolver: zodResolver(residenceInputSchema), defaultValues: defaults });
  const [regionCode, districtCode] = useWatch({ control: form.control, name: ["regionCode", "districtCode"] });
  const regionDistricts = useMemo(
    () => districts.filter((d) => d.regionCode === regionCode),
    [districts, regionCode],
  );
  const initialChosen: Chosen | null = residence.locality
    ? {
        ...residence.locality,
        districtCode: residence.district?.code ?? "",
        where: [residence.district?.name, residence.region?.name].filter(Boolean).join(", "),
      }
    : null;
  const [chosen, setChosen] = useState<Chosen | null>(initialChosen);
  const [typing, setTyping] = useState(Boolean(residence.localityText));
  const { errors } = form.formState;
  const set = (name: keyof ResidenceInput, value: string) =>
    form.setValue(name, value, { shouldDirty: true, shouldValidate: name === "localityText" });

  const choose = (locality: Locality | null) => {
    setChosen(
      locality
        ? {
            id: locality.id,
            name: locality.name,
            kind: locality.kind,
            districtCode: locality.districtCode,
            where: `${locality.districtName}, ${locality.regionName}`,
          }
        : null,
    );
    set("localityId", locality?.id ?? "");
    if (locality) {
      set("regionCode", locality.regionCode);
      set("districtCode", locality.districtCode);
      set("localityText", "");
      setTyping(false);
    }
  };

  return (
    <SectionEditDialog
      title="Edit residence"
      description={
        residence.point
          ? "Record what the person knows; every part is optional. Changing the region, district or locality removes the exact pin."
          : "Record what the person knows; every part is optional."
      }
      form={form}
      defaults={defaults}
      onOpen={() => {
        setChosen(initialChosen);
        setTyping(Boolean(residence.localityText));
      }}
      save={(values, key) => {
        const patch = residencePatch(residence, values);
        return Object.keys(patch).length === 0 ? null : updateResidenceAction(scope.orgSlug, personId, patch, key);
      }}
      success="Residence saved."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.regionCode) || undefined}>
          <FieldLabel htmlFor="residence-region">
            Region <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <NativeSelect
            id="residence-region"
            {...form.register("regionCode", {
              onChange: () => {
                set("districtCode", "");
                choose(null);
              },
            })}
          >
            <option value="">Not recorded</option>
            {regions.map((region) => (
              <option key={region.code} value={region.code}>
                {region.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field data-invalid={Boolean(errors.districtCode) || undefined}>
          <FieldLabel htmlFor="residence-district">
            District <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <NativeSelect
            id="residence-district"
            disabled={!regionCode}
            {...form.register("districtCode", {
              // A listed locality belongs to one district; another district drops it.
              onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
                if (chosen && event.target.value !== chosen.districtCode) choose(null);
              },
            })}
          >
            <option value="">{regionCode ? "Not recorded" : "Choose a region first"}</option>
            {regionDistricts.map((district) => (
              <option key={district.code} value={district.code}>
                {district.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      {typing ? (
        <div className="flex flex-col gap-1">
          <TextField
            form={form}
            name="localityText"
            label="Town or neighbourhood"
            maxLength={120}
            placeholder="As the person names it"
            description="Not in the list. Choose the district above if you know it."
          />
          <Button
            type="button"
            variant="link"
            size="sm"
            className="self-start px-0"
            onClick={() => {
              set("localityText", "");
              setTyping(false);
            }}
          >
            Search the list instead
          </Button>
        </div>
      ) : (
        <LocalityPicker
          scope={scope}
          regionCode={regionCode}
          districtCode={districtCode}
          chosen={chosen}
          onChoose={choose}
          onType={() => {
            choose(null);
            setTyping(true);
          }}
        />
      )}

      <TextField form={form} name="streetAddress" label="House or street" maxLength={200} placeholder="House number, street name" />
      <TextField
        form={form}
        name="landmark"
        label="Landmark"
        maxLength={200}
        placeholder="e.g. Behind the fuel station, blue gate"
      />
      <Field data-invalid={Boolean(errors.directions) || undefined}>
        <FieldLabel htmlFor="person-directions">
          How to get there <span className="font-normal text-muted-foreground">(optional)</span>
        </FieldLabel>
        <Textarea
          id="person-directions"
          autoComplete="off"
          rows={3}
          maxLength={500}
          aria-invalid={Boolean(errors.directions) || undefined}
          placeholder="In the person's own words"
          {...form.register("directions")}
        />
        {errors.directions?.message ? <FieldError>{errors.directions.message}</FieldError> : null}
      </Field>
      <TextField
        form={form}
        name="digitalAddress"
        label="Digital address"
        maxLength={16}
        placeholder="GA-123-4567"
        autoCapitalize="characters"
        className="w-full sm:w-56"
        description="GhanaPost GPS address, if they know it."
      />
      <p className="text-xs text-muted-foreground">{PLACES_ATTRIBUTION}</p>
    </SectionEditDialog>
  );
}

function LocalityPicker({
  scope,
  regionCode,
  districtCode,
  chosen,
  onChoose,
  onType,
}: {
  scope: Scope;
  regionCode: string;
  districtCode: string;
  chosen: Chosen | null;
  onChoose: (locality: Locality | null) => void;
  onType: () => void;
}) {
  const id = useId();
  const [input, setInput] = useState("");
  const search = useLocalitySearch(
    scope,
    input,
    { regionCode: regionCode || undefined, districtCode: districtCode || undefined },
    chosen === null,
  );
  const items = search.data ?? [];

  if (chosen) {
    return (
      <Field>
        <FieldLabel id={`${id}-label`}>Town or neighbourhood</FieldLabel>
        <div
          aria-labelledby={`${id}-label`}
          className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2 text-sm"
        >
          <MapPinIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="font-medium">
              {chosen.name} <span className="font-normal text-muted-foreground">· {localityKindLabel(chosen.kind)}</span>
            </div>
            <div className="truncate text-muted-foreground">{chosen.where}</div>
          </div>
          <Button type="button" size="icon" variant="ghost" aria-label={`Remove ${chosen.name}`} onClick={() => onChoose(null)}>
            <XIcon aria-hidden />
          </Button>
        </div>
      </Field>
    );
  }

  return (
    <Field>
      <FieldLabel htmlFor={`${id}-input`}>
        Town or neighbourhood <span className="font-normal text-muted-foreground">(optional)</span>
      </FieldLabel>
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id={`${id}-input`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type at least two letters, e.g. Madina"
          className="pl-9"
          autoComplete="off"
          maxLength={60}
          aria-controls={`${id}-list`}
          aria-describedby={`${id}-status`}
        />
      </div>
      <div id={`${id}-status`} aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
        {search.isFetching ? (
          <span className="flex items-center gap-2">
            <Spinner /> Searching…
          </span>
        ) : search.error ? (
          <span className="text-destructive">
            {search.error.kind === "forbidden" ? "You can't search places." : "Place search is unavailable right now."}
          </span>
        ) : search.data && items.length === 0 ? (
          "No matching places" + (districtCode ? " in this district." : regionCode ? " in this region." : ".")
        ) : null}
      </div>
      {items.length > 0 ? (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Matching places"
          className="flex max-h-56 flex-col overflow-y-auto rounded-lg border"
        >
          {items.map((locality) => (
            <li key={locality.id} role="option" aria-selected={false}>
              <button
                type="button"
                onClick={() => {
                  onChoose(locality);
                  setInput("");
                }}
                className="flex w-full items-start gap-3 border-b px-3 py-2.5 text-left text-sm last:border-b-0 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                <CheckIcon className="mt-0.5 size-4 shrink-0 opacity-0" aria-hidden />
                <span className="min-w-0">
                  <span className="font-medium">{locality.name}</span>
                  <span className="text-muted-foreground"> · {localityKindLabel(locality.kind)}</span>
                  <span className="block truncate text-muted-foreground">
                    {locality.districtName}, {locality.regionName}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <FieldDescription>
        Not in the list?{" "}
        <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={onType}>
          Type the name instead
        </Button>
      </FieldDescription>
    </Field>
  );
}
