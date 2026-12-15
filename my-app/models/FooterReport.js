import mongoose from 'mongoose';
import { VALID_FOOTER_REPORT_SLUGS } from '../lib/footerReports';

const FooterReportSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: [true, 'Please select a report category'],
      enum: VALID_FOOTER_REPORT_SLUGS,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide a report title'],
      trim: true,
    },
    reportLink: {
      type: String,
      required: [true, 'Please provide a PDF upload or report link'],
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.models.FooterReport ||
  mongoose.model('FooterReport', FooterReportSchema);
