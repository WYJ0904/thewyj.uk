import { navigation } from "./messages/navigation.js?release=20261219-aeris-task58-rc1";
import { access } from "./messages/access.js?release=20261219-aeris-task58-rc1";
import { records } from "./messages/records.js?release=20261219-aeris-task58-rc1";
import { admin } from "./messages/admin.js?release=20261219-aeris-task58-rc1";
import { toolbox } from "./messages/toolbox.js?release=20261219-aeris-task58-rc1";
import { practice } from "./messages/practice.js?release=20261219-aeris-task58-rc1";
import { checkout } from "./messages/checkout.js?release=20261219-aeris-task58-rc1";
import { operations } from "./messages/operations.js?release=20261219-aeris-task58-rc1";
import { journey } from "./messages/journey.js?release=20261219-aeris-task58-rc1";
import { validation } from "./messages/validation.js?release=20261219-aeris-task58-rc1";
import { extensions } from "./messages/extensions.js?release=20261219-aeris-task58-rc1";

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
