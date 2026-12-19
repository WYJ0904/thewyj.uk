import { navigation } from "./messages/navigation.js?release=20261219-aeris-task54-architecture";
import { access } from "./messages/access.js?release=20261219-aeris-task54-architecture";
import { records } from "./messages/records.js?release=20261219-aeris-task54-architecture";
import { admin } from "./messages/admin.js?release=20261219-aeris-task54-architecture";
import { toolbox } from "./messages/toolbox.js?release=20261219-aeris-task54-architecture";
import { practice } from "./messages/practice.js?release=20261219-aeris-task54-architecture";
import { checkout } from "./messages/checkout.js?release=20261219-aeris-task54-architecture";
import { operations } from "./messages/operations.js?release=20261219-aeris-task54-architecture";
import { journey } from "./messages/journey.js?release=20261219-aeris-task54-architecture";
import { validation } from "./messages/validation.js?release=20261219-aeris-task54-architecture";
import { extensions } from "./messages/extensions.js?release=20261219-aeris-task54-architecture";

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
