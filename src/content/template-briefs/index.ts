import type {
  BriefAnswers,
  BriefCondition,
  BriefSection,
  BriefState,
} from '../../lib/client-brief/types';
import { barber01 } from './barber-01';
import { tailoring02 } from './tailoring-02';
import { automotive03 } from './automotive-03';
import { cleaning04 } from './cleaning-04';
import { juiceBar05 } from './juice-bar-05';
import { gym06 } from './gym-06';
import { consultant07 } from './consultant-07';
import { beauty08 } from './beauty-08';
import { wedding09 } from './wedding-09';
import { plumbing10 } from './plumbing-10';
import { kitchens13 } from './kitchens-13';
import { pasta14 } from './pasta-14';
import { repairs15 } from './repairs-15';
import { driving16 } from './driving-16';
import { consulting17 } from './consulting-17';
import { garden18 } from './garden-18';
import { accounts19 } from './accounts-19';
import { joinery20 } from './joinery-20';
import { roofing22 } from './roofing-22';
import { grooming23 } from './grooming-23';
import { electrical24 } from './electrical-24';
import { photography25 } from './photography-25';
import { dental26 } from './dental-26';
import { optical27 } from './optical-27';
import { physio28 } from './physio-28';
import { design21 } from './design-21';

// One schema per template. Field ids must be unique across all schemas
// (prefix them with the template, like barberServices), because answers are flat.
export interface TemplateBriefSchema {
  id: string;
  // Prefix of this schema's field ids, like barber for barberServices.
  prefix: string;
  sections: BriefSection[];
  // Photos to send for this template (the logo and "None for now" are added for every template).
  files: Record<string, string>;
  // When the customer's choice in this schema makes the core booking link required.
  bookingLinkWhen?: BriefCondition;
  // Template-specific data in the shape of the template's content file; null keeps the demo copy.
  toTemplateData: (answers: BriefAnswers, rows: BriefState['rows']) => Record<string, unknown>;
}

// Templates without a schema appear in the picker as "Coming soon".
export const templateBriefSchemas: Record<string, TemplateBriefSchema> = Object.fromEntries(
  [
    barber01,
    tailoring02,
    automotive03,
    cleaning04,
    juiceBar05,
    gym06,
    consultant07,
    beauty08,
    wedding09,
    plumbing10,
    kitchens13,
    pasta14,
    repairs15,
    driving16,
    consulting17,
    garden18,
    accounts19,
    joinery20,
    design21,
    roofing22,
    grooming23,
    electrical24,
    photography25,
    dental26,
    optical27,
    physio28,
  ].map((schema) => [schema.id, schema]),
);
