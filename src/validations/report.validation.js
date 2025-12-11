import Joi from "joi";

export const postReportValidation = Joi.object({
  userId: Joi.string().required(),
  customerId: Joi.string().required(),
  contactingDate: Joi.date().required(),
  status: Joi.string().valid("accept", "reject").required(),
});
