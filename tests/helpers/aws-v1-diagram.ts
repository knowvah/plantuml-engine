/** Issue #172's own repro, verbatim: two buckets from the legacy `aws` (v1) stdlib bundle. */
export const AWS_V1_DIAGRAM = `@startuml
!include <aws/common>
!include <aws/Storage/AmazonS3/AmazonS3>
!include <aws/Storage/AmazonS3/bucket/bucket>

AMAZONS3(s3) {
    BUCKET(site,www.insecurity.co)
    BUCKET(logs,logs.insecurity.co)
}

site .r.> logs : events
@enduml`;
