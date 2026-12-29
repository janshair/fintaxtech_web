import type { TimeZonePlace } from '../../lib/call-times';
import type { ServiceId } from '../../lib/types';
import type { Link } from './links';

type Row = [title: string, text: string, ...links: Link[]];

/** The wording for one place: an overview, then a title, paragraph and links per service. */
export type PlaceCopy = {
  // Add the country when a UK or other listed place has the same name.
  name: string;
  // How the name reads in a sentence, such as “County Kerry”.
  inText?: string;
  // A state, province, county or region instead of a city.
  region?: true;
  // A time zone, or named places where one area has two.
  zones: string | TimeZonePlace[];
  overview: string;
} & Record<ServiceId, Row>;
