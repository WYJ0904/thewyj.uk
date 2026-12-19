import { navigation } from "./messages/navigation.js?release=20261219-aeris-task52-motion";
import { access } from "./messages/access.js?release=20261219-aeris-task52-motion";
import { records } from "./messages/records.js?release=20261219-aeris-task52-motion";
import { admin } from "./messages/admin.js?release=20261219-aeris-task52-motion";
import { toolbox } from "./messages/toolbox.js?release=20261219-aeris-task52-motion";
import { practice } from "./messages/practice.js?release=20261219-aeris-task52-motion";
import { checkout } from "./messages/checkout.js?release=20261219-aeris-task52-motion";
import { operations } from "./messages/operations.js?release=20261219-aeris-task52-motion";
import { journey } from "./messages/journey.js?release=20261219-aeris-task52-motion";
import { validation } from "./messages/validation.js?release=20261219-aeris-task52-motion";
import { extensions } from "./messages/extensions.js?release=20261219-aeris-task52-motion";

// Preserve the original iteration order for consumers of the complete catalogue.
export const messages = {
  ...navigation,
  ...access,
  ...records,
  ...admin,
  ...toolbox,
  ...practice,
  ...checkout,
  ...operations,
  ...journey,
  ...validation,
  ...extensions,
};
