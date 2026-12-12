import Report from '../Report';
type ReportIssueLinkProps = {
  recordType: string;
  recordId: string;
  recordName: string;
  pagePath: string;
  className?: string;
};

export default function ReportIssueLink({
  recordType,
  recordId,
  recordName,
  pagePath,
  className = '',
}: ReportIssueLinkProps) {
  return (
    <div className={className}>
      <Report
        record={recordName + ' · ' + recordType + ' · ' + recordId}
        pagePath={pagePath}
      />
    </div>
  );
}
