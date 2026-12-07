// 高度モード B8＋拡張 E8：CloudFormation 高度差分（公式ドキュメント掲載 1,798 種別、
// 全プロパティを公式 Resource Specification JSON 272.0.0 で照合し完全収載）。

export const referenceAdvanced = [
 {
  "name": "AWS::Invoicing::ProcurementPortalPreference",
  "category": "AWS::Invoicing",
  "syntax": "Type: AWS::Invoicing::ProcurementPortalPreference",
  "description": "AWS::Invoicing::ProcurementPortalPreference を作成するリソースタイプです。全プロパティ（全14件）：BuyerDomain（必須・String）、BuyerIdentifier（必須・String）、Contacts（必須・List<Contact>）、EinvoiceDeliveryEnabled（必須・Boolean）、EinvoiceDeliveryPreference（EinvoiceDeliveryPreference）、ProcurementPortalInstanceEndpoint（String）、ProcurementPortalName（必須・String）、ProcurementPortalSharedSecret（String）、PurchaseOrderRetrievalEnabled（必須・Boolean）、Selector（ProcurementPortalPreferenceSelector）、SupplierDomain（必須・String）、SupplierIdentifier（必須・String）、Tags（List<Tag>）、TestEnvPreference（TestEnvPreference）。Contact型のサブプロパティ（全2件）：Email（String）、Name（String）。EinvoiceDeliveryPreference型のサブプロパティ（全6件）：ConnectionTestingMethod（String）、EinvoiceDeliveryActivationDate（String）、EinvoiceDeliveryAttachmentTypes（List<String>）、EinvoiceDeliveryDocumentTypes（List<String>）、Protocol（String）、PurchaseOrderDataSources（List<PurchaseOrderDataSource>）。ProcurementPortalPreferenceSelector型のサブプロパティ（全1件）：InvoiceUnitArns（List<String>）。PurchaseOrderDataSource型のサブプロパティ（全2件）：EinvoiceDeliveryDocumentType（String）、PurchaseOrderDataSourceType（String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。TestEnvPreference型のサブプロパティ（全6件）：BuyerDomain（String）、BuyerIdentifier（String）、ProcurementPortalInstanceEndpoint（String）、ProcurementPortalSharedSecret（String）、SupplierDomain（String）、SupplierIdentifier（String）。",
  "example": "ProcurementPortalPreference:\n  Type: AWS::Invoicing::ProcurementPortalPreference\n  Properties:\n    BuyerDomain: \"example\"\n    BuyerIdentifier: \"example\"\n    Contacts: []",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-invoicing-procurementportalpreference.html"
 },
 {
  "name": "AWS::OSIS::Pipeline",
  "category": "AWS::OSIS",
  "syntax": "Type: AWS::OSIS::Pipeline",
  "description": "AWS::OSIS::Pipeline を作成するリソースタイプです。全プロパティ（全11件）：BufferOptions（BufferOptions）、EncryptionAtRestOptions（EncryptionAtRestOptions）、LogPublishingOptions（LogPublishingOptions）、MaxUnits（必須・Integer）、MinUnits（必須・Integer）、PipelineConfigurationBody（必須・String）、PipelineName（必須・String）、PipelineRoleArn（String）、ResourcePolicy（ResourcePolicy）、Tags（List<Tag>）、VpcOptions（VpcOptions）。BufferOptions型のサブプロパティ（全1件）：PersistentBufferEnabled（必須・Boolean）。CloudWatchLogDestination型のサブプロパティ（全1件）：LogGroup（必須・String）。EncryptionAtRestOptions型のサブプロパティ（全1件）：KmsKeyArn（必須・String）。LogPublishingOptions型のサブプロパティ（全2件）：CloudWatchLogDestination（CloudWatchLogDestination）、IsLoggingEnabled（Boolean）。ResourcePolicy型のサブプロパティ（全1件）：Policy（必須・Json）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。VpcAttachmentOptions型のサブプロパティ（全2件）：AttachToVpc（必須・Boolean）、CidrBlock（必須・String）。VpcEndpoint型のサブプロパティ（全3件）：VpcEndpointId（String）、VpcId（String）、VpcOptions（VpcOptions）。VpcOptions型のサブプロパティ（全4件）：SecurityGroupIds（List<String>）、SubnetIds（必須・List<String>）、VpcAttachmentOptions（VpcAttachmentOptions）、VpcEndpointManagement（String）。",
  "example": "Pipeline:\n  Type: AWS::OSIS::Pipeline\n  Properties:\n    MaxUnits: 1\n    MinUnits: 1\n    PipelineConfigurationBody: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-osis-pipeline.html"
 },
 {
  "name": "AWS::OSIS::PipelineEndpoint",
  "category": "AWS::OSIS",
  "syntax": "Type: AWS::OSIS::PipelineEndpoint",
  "description": "AWS::OSIS::PipelineEndpoint を作成するリソースタイプです。全プロパティ（全2件）：PipelineArn（必須・String）、VpcOptions（必須・VpcOptions）。VpcOptions型のサブプロパティ（全2件）：SecurityGroupIds（List<String>）、SubnetIds（List<String>）。",
  "example": "PipelineEndpoint:\n  Type: AWS::OSIS::PipelineEndpoint\n  Properties:\n    PipelineArn: \"example\"\n    VpcOptions: {}",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-osis-pipelineendpoint.html"
 },
 {
  "name": "AWS::PCAConnectorSCEP::Challenge",
  "category": "AWS::PCAConnectorSCEP",
  "syntax": "Type: AWS::PCAConnectorSCEP::Challenge",
  "description": "AWS::PCAConnectorSCEP::Challenge を作成するリソースタイプです。全プロパティ（全2件）：ConnectorArn（必須・String）、Tags（Map<String>）。",
  "example": "Challenge:\n  Type: AWS::PCAConnectorSCEP::Challenge\n  Properties:\n    ConnectorArn: \"example\"\n    Tags: {}",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-pcaconnectorscep-challenge.html"
 },
 {
  "name": "AWS::PCAConnectorSCEP::Connector",
  "category": "AWS::PCAConnectorSCEP",
  "syntax": "Type: AWS::PCAConnectorSCEP::Connector",
  "description": "AWS::PCAConnectorSCEP::Connector を作成するリソースタイプです。全プロパティ（全4件）：CertificateAuthorityArn（必須・String）、MobileDeviceManagement（MobileDeviceManagement）、Tags（Map<String>）、VpcEndpointId（String）。IntuneConfiguration型のサブプロパティ（全2件）：AzureApplicationId（必須・String）、Domain（必須・String）。MobileDeviceManagement型のサブプロパティ（全1件）：Intune（必須・IntuneConfiguration）。OpenIdConfiguration型のサブプロパティ（全3件）：Audience（String）、Issuer（String）、Subject（String）。",
  "example": "Connector:\n  Type: AWS::PCAConnectorSCEP::Connector\n  Properties:\n    CertificateAuthorityArn: \"example\"\n    MobileDeviceManagement: {}\n    Tags: {}",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-pcaconnectorscep-connector.html"
 },
 {
  "name": "AWS::ResourceGroups::Group",
  "category": "AWS::ResourceGroups",
  "syntax": "Type: AWS::ResourceGroups::Group",
  "description": "AWS::ResourceGroups::Group を作成するリソースタイプです。全プロパティ（全6件）：Configuration（List<ConfigurationItem>）、Description（String）、Name（必須・String）、ResourceQuery（ResourceQuery）、Resources（List<String>）、Tags（List<Tag>）。ConfigurationItem型のサブプロパティ（全2件）：Parameters（List<ConfigurationParameter>）、Type（String）。ConfigurationParameter型のサブプロパティ（全2件）：Name（String）、Values（List<String>）。Query型のサブプロパティ（全3件）：ResourceTypeFilters（List<String>）、StackIdentifier（String）、TagFilters（List<TagFilter>）。ResourceQuery型のサブプロパティ（全2件）：Query（Query）、Type（String）。Tag型のサブプロパティ（全2件）：Key（String）、Value（String）。TagFilter型のサブプロパティ（全2件）：Key（String）、Values（List<String>）。",
  "example": "Group:\n  Type: AWS::ResourceGroups::Group\n  Properties:\n    Name: \"example\"\n    Configuration: []\n    Description: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-resourcegroups-group.html"
 },
 {
  "name": "AWS::ResourceGroups::TagSyncTask",
  "category": "AWS::ResourceGroups",
  "syntax": "Type: AWS::ResourceGroups::TagSyncTask",
  "description": "AWS::ResourceGroups::TagSyncTask を作成するリソースタイプです。全プロパティ（全4件）：Group（必須・String）、RoleArn（必須・String）、TagKey（必須・String）、TagValue（必須・String）。",
  "example": "TagSyncTask:\n  Type: AWS::ResourceGroups::TagSyncTask\n  Properties:\n    Group: \"example\"\n    RoleArn: \"example\"\n    TagKey: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-resourcegroups-tagsynctask.html"
 },
 {
  "name": "AWS::SSMQuickSetup::ConfigurationManager",
  "category": "AWS::SSMQuickSetup",
  "syntax": "Type: AWS::SSMQuickSetup::ConfigurationManager",
  "description": "AWS::SSMQuickSetup::ConfigurationManager を作成するリソースタイプです。全プロパティ（全4件）：ConfigurationDefinitions（必須・List<ConfigurationDefinition>）、Description（String）、Name（String）、Tags（Map<String>）。ConfigurationDefinition型のサブプロパティ（全6件）：LocalDeploymentAdministrationRoleArn（String）、LocalDeploymentExecutionRoleName（String）、Parameters（必須・Map<String>）、Type（必須・String）、TypeVersion（String）、id（String）。StatusSummary型のサブプロパティ（全5件）：LastUpdatedAt（必須・String）、Status（String）、StatusDetails（Map<String>）、StatusMessage（String）、StatusType（必須・String）。",
  "example": "ConfigurationManager:\n  Type: AWS::SSMQuickSetup::ConfigurationManager\n  Properties:\n    ConfigurationDefinitions: []\n    Description: \"example\"\n    Name: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-ssmquicksetup-configurationmanager.html"
 },
 {
  "name": "AWS::SSMQuickSetup::LifecycleAutomation",
  "category": "AWS::SSMQuickSetup",
  "syntax": "Type: AWS::SSMQuickSetup::LifecycleAutomation",
  "description": "AWS::SSMQuickSetup::LifecycleAutomation を作成するリソースタイプです。全プロパティ（全4件）：AutomationDocument（必須・String）、AutomationParameters（必須・Json）、ResourceKey（必須・String）、Tags（Map<String>）。",
  "example": "LifecycleAutomation:\n  Type: AWS::SSMQuickSetup::LifecycleAutomation\n  Properties:\n    AutomationDocument: \"example\"\n    AutomationParameters: {}\n    ResourceKey: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-ssmquicksetup-lifecycleautomation.html"
 },
 {
  "name": "AWS::Synthetics::Canary",
  "category": "AWS::Synthetics",
  "syntax": "Type: AWS::Synthetics::Canary",
  "description": "AWS::Synthetics::Canary を作成するリソースタイプです。全プロパティ（全20件）：ArtifactConfig（ArtifactConfig）、ArtifactS3Location（必須・String）、BrowserConfigs（List<BrowserConfig>）、Code（必須・Code）、DryRunAndUpdate（Boolean）、ExecutionRoleArn（必須・String）、FailureRetentionPeriod（Integer）、KmsKeyArn（String）、Name（必須・String）、ProvisionedResourceCleanup（String）、Replicas（List<Replica>）、ResourcesToReplicateTags（List<String>）、RunConfig（RunConfig）、RuntimeVersion（必須・String）、Schedule（必須・Schedule）、StartCanaryAfterCreation（Boolean）、SuccessRetentionPeriod（Integer）、Tags（List<Tag>）、VPCConfig（VPCConfig）、VisualReferences（List<VisualReference>）。ArtifactConfig型のサブプロパティ（全1件）：S3Encryption（S3Encryption）。BaseScreenshot型のサブプロパティ（全2件）：IgnoreCoordinates（List<String>）、ScreenshotName（必須・String）。BrowserConfig型のサブプロパティ（全1件）：BrowserType（必須・String）。Code型のサブプロパティ（全8件）：BlueprintTypes（List<String>）、Dependencies（List<Dependency>）、Handler（String）、S3Bucket（String）、S3Key（String）、S3ObjectVersion（String）、Script（String）、SourceLocationArn（String）。Dependency型のサブプロパティ（全2件）：Reference（必須・String）、Type（String）。Replica型のサブプロパティ（全8件）：CanaryState（String）、KmsKeyArn（String）、LastModified（Double）、Location（必須・String）、ReplicationStatus（ReplicaReplicationStatus）、ResourcesToReplicateTags（List<String>）、Tags（List<Tag>）、VpcConfig（VPCConfig）。ReplicaReplicationStatus型のサブプロパティ（全1件）：State（String）。RetryConfig型のサブプロパティ（全1件）：MaxRetries（必須・Integer）。RunConfig型のサブプロパティ（全5件）：ActiveTracing（Boolean）、EnvironmentVariables（Map<String>）、EphemeralStorage（Integer）、MemoryInMB（Integer）、TimeoutInSeconds（Integer）。S3Encryption型のサブプロパティ（全2件）：EncryptionMode（String）、KmsKeyArn（String）。Schedule型のサブプロパティ（全3件）：DurationInSeconds（String）、Expression（必須・String）、RetryConfig（RetryConfig）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。VPCConfig型のサブプロパティ（全4件）：Ipv6AllowedForDualStack（Boolean）、SecurityGroupIds（必須・List<String>）、SubnetIds（必須・List<String>）、VpcId（String）。VisualReference型のサブプロパティ（全3件）：BaseCanaryRunId（必須・String）、BaseScreenshots（List<BaseScreenshot>）、BrowserType（String）。",
  "example": "Canary:\n  Type: AWS::Synthetics::Canary\n  Properties:\n    ArtifactS3Location: \"example\"\n    Code: {}\n    ExecutionRoleArn: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-synthetics-canary.html"
 },
 {
  "name": "AWS::Synthetics::Group",
  "category": "AWS::Synthetics",
  "syntax": "Type: AWS::Synthetics::Group",
  "description": "AWS::Synthetics::Group を作成するリソースタイプです。全プロパティ（全3件）：Name（必須・String）、ResourceArns（List<String>）、Tags（List<Tag>）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Group:\n  Type: AWS::Synthetics::Group\n  Properties:\n    Name: \"example\"\n    ResourceArns: []\n    Tags: []",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-synthetics-group.html"
 },
 {
  "name": "AWS::AutoScalingPlans::ScalingPlan",
  "category": "AWS::AutoScalingPlans",
  "syntax": "Type: AWS::AutoScalingPlans::ScalingPlan",
  "description": "AWS::AutoScalingPlans::ScalingPlan を作成するリソースタイプです。全プロパティ（全2件）：ApplicationSource（必須・ApplicationSource）、ScalingInstructions（必須・List<ScalingInstruction>）。ApplicationSource型のサブプロパティ（全2件）：CloudFormationStackARN（String）、TagFilters（List<TagFilter>）。CustomizedLoadMetricSpecification型のサブプロパティ（全5件）：Dimensions（List<MetricDimension>）、MetricName（必須・String）、Namespace（必須・String）、Statistic（必須・String）、Unit（String）。CustomizedScalingMetricSpecification型のサブプロパティ（全5件）：Dimensions（List<MetricDimension>）、MetricName（必須・String）、Namespace（必須・String）、Statistic（必須・String）、Unit（String）。MetricDimension型のサブプロパティ（全2件）：Name（必須・String）、Value（必須・String）。PredefinedLoadMetricSpecification型のサブプロパティ（全2件）：PredefinedLoadMetricType（必須・String）、ResourceLabel（String）。PredefinedScalingMetricSpecification型のサブプロパティ（全2件）：PredefinedScalingMetricType（必須・String）、ResourceLabel（String）。ScalingInstruction型のサブプロパティ（全14件）：CustomizedLoadMetricSpecification（CustomizedLoadMetricSpecification）、DisableDynamicScaling（Boolean）、MaxCapacity（必須・Integer）、MinCapacity（必須・Integer）、PredefinedLoadMetricSpecification（PredefinedLoadMetricSpecification）、PredictiveScalingMaxCapacityBehavior（String）、PredictiveScalingMaxCapacityBuffer（Integer）、PredictiveScalingMode（String）、ResourceId（必須・String）、ScalableDimension（必須・String）、ScalingPolicyUpdateBehavior（String）、ScheduledActionBufferTime（Integer）、ServiceNamespace（必須・String）、TargetTrackingConfigurations（必須・List<TargetTrackingConfiguration>）。TagFilter型のサブプロパティ（全2件）：Key（必須・String）、Values（List<String>）。TargetTrackingConfiguration型のサブプロパティ（全7件）：CustomizedScalingMetricSpecification（CustomizedScalingMetricSpecification）、DisableScaleIn（Boolean）、EstimatedInstanceWarmup（Integer）、PredefinedScalingMetricSpecification（PredefinedScalingMetricSpecification）、ScaleInCooldown（Integer）、ScaleOutCooldown（Integer）、TargetValue（必須・Double）。",
  "example": "ScalingPlan:\n  Type: AWS::AutoScalingPlans::ScalingPlan\n  Properties:\n    ApplicationSource: {}\n    ScalingInstructions: []",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-autoscalingplans-scalingplan.html"
 },
 {
  "name": "AWS::Billing::BillingView",
  "category": "AWS::Billing",
  "syntax": "Type: AWS::Billing::BillingView",
  "description": "AWS::Billing::BillingView を作成するリソースタイプです。全プロパティ（全5件）：DataFilterExpression（DataFilterExpression）、Description（String）、Name（必須・String）、SourceViews（必須・List<String>）、Tags（List<Tag>）。DataFilterExpression型のサブプロパティ（全3件）：Dimensions（Dimensions）、Tags（Tags）、TimeRange（TimeRange）。Dimensions型のサブプロパティ（全2件）：Key（String）、Values（List<String>）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。Tags型のサブプロパティ（全2件）：Key（String）、Values（List<String>）。TimeRange型のサブプロパティ（全2件）：BeginDateInclusive（String）、EndDateInclusive（String）。",
  "example": "BillingView:\n  Type: AWS::Billing::BillingView\n  Properties:\n    Name: \"example\"\n    SourceViews: []\n    DataFilterExpression: {}",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-billing-billingview.html"
 },
 {
  "name": "AWS::CodeCommit::Repository",
  "category": "AWS::CodeCommit",
  "syntax": "Type: AWS::CodeCommit::Repository",
  "description": "AWS::CodeCommit::Repository を作成するリソースタイプです。全プロパティ（全6件）：Code（Code）、KmsKeyId（String）、RepositoryDescription（String）、RepositoryName（必須・String）、Tags（List<Tag>）、Triggers（List<RepositoryTrigger>）。Code型のサブプロパティ（全2件）：BranchName（String）、S3（必須・S3）。RepositoryTrigger型のサブプロパティ（全5件）：Branches（List<String>）、CustomData（String）、DestinationArn（必須・String）、Events（必須・List<String>）、Name（必須・String）。S3型のサブプロパティ（全3件）：Bucket（必須・String）、Key（必須・String）、ObjectVersion（String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Repository:\n  Type: AWS::CodeCommit::Repository\n  Properties:\n    RepositoryName: \"example\"\n    Code: {}\n    KmsKeyId: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-codecommit-repository.html"
 },
 {
  "name": "AWS::CodeStar::GitHubRepository",
  "category": "AWS::CodeStar",
  "syntax": "Type: AWS::CodeStar::GitHubRepository",
  "description": "AWS::CodeStar::GitHubRepository を作成するリソースタイプです。全プロパティ（全8件）：Code（Code）、ConnectionArn（String）、EnableIssues（Boolean）、IsPrivate（Boolean）、RepositoryAccessToken（String）、RepositoryDescription（String）、RepositoryName（必須・String）、RepositoryOwner（必須・String）。Code型のサブプロパティ（全1件）：S3（必須・S3）。S3型のサブプロパティ（全3件）：Bucket（必須・String）、Key（必須・String）、ObjectVersion（String）。",
  "example": "GitHubRepository:\n  Type: AWS::CodeStar::GitHubRepository\n  Properties:\n    RepositoryName: \"example\"\n    RepositoryOwner: \"example\"\n    Code: {}",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-codestar-githubrepository.html"
 },
 {
  "name": "AWS::ConnectCampaigns::Campaign",
  "category": "AWS::ConnectCampaigns",
  "syntax": "Type: AWS::ConnectCampaigns::Campaign",
  "description": "AWS::ConnectCampaigns::Campaign を作成するリソースタイプです。全プロパティ（全5件）：ConnectInstanceArn（必須・String）、DialerConfig（必須・DialerConfig）、Name（必須・String）、OutboundCallConfig（必須・OutboundCallConfig）、Tags（List<Tag>）。AgentlessDialerConfig型のサブプロパティ（全1件）：DialingCapacity（Double）。AnswerMachineDetectionConfig型のサブプロパティ（全2件）：AwaitAnswerMachinePrompt（Boolean）、EnableAnswerMachineDetection（必須・Boolean）。DialerConfig型のサブプロパティ（全3件）：AgentlessDialerConfig（AgentlessDialerConfig）、PredictiveDialerConfig（PredictiveDialerConfig）、ProgressiveDialerConfig（ProgressiveDialerConfig）。OutboundCallConfig型のサブプロパティ（全4件）：AnswerMachineDetectionConfig（AnswerMachineDetectionConfig）、ConnectContactFlowArn（必須・String）、ConnectQueueArn（String）、ConnectSourcePhoneNumber（String）。PredictiveDialerConfig型のサブプロパティ（全2件）：BandwidthAllocation（必須・Double）、DialingCapacity（Double）。ProgressiveDialerConfig型のサブプロパティ（全2件）：BandwidthAllocation（必須・Double）、DialingCapacity（Double）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Campaign:\n  Type: AWS::ConnectCampaigns::Campaign\n  Properties:\n    ConnectInstanceArn: \"example\"\n    DialerConfig: {}\n    Name: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-connectcampaigns-campaign.html"
 },
 {
  "name": "AWS::DSQL::Cluster",
  "category": "AWS::DSQL",
  "syntax": "Type: AWS::DSQL::Cluster",
  "description": "AWS::DSQL::Cluster を作成するリソースタイプです。全プロパティ（全5件）：DeletionProtectionEnabled（Boolean）、KmsEncryptionKey（String）、MultiRegionProperties（MultiRegionProperties）、PolicyDocument（String）、Tags（List<Tag>）。EncryptionDetails型のサブプロパティ（全3件）：EncryptionStatus（String）、EncryptionType（String）、KmsKeyArn（String）。MultiRegionProperties型のサブプロパティ（全2件）：Clusters（List<String>）、WitnessRegion（String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Cluster:\n  Type: AWS::DSQL::Cluster\n  Properties:\n    DeletionProtectionEnabled: true\n    KmsEncryptionKey: \"example\"\n    MultiRegionProperties: {}",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-dsql-cluster.html"
 },
 {
  "name": "AWS::EVS::Environment",
  "category": "AWS::EVS",
  "syntax": "Type: AWS::EVS::Environment",
  "description": "AWS::EVS::Environment を作成するリソースタイプです。全プロパティ（全14件）：ConnectivityInfo（ConnectivityInfo）、EnvironmentName（String）、Hosts（List<HostInfoForCreate>）、InitialVlans（InitialVlans）、KmsKeyId（String）、LicenseInfo（LicenseInfo）、ServiceAccessSecurityGroups（ServiceAccessSecurityGroups）、ServiceAccessSubnetId（必須・String）、SiteId（String）、Tags（List<Tag>）、TermsAccepted（必須・Boolean）、VcfHostnames（VcfHostnames）、VcfVersion（必須・String）、VpcId（必須・String）。Check型のサブプロパティ（全3件）：ImpairedSince（String）、Result（必須・String）、Type（必須・String）。ConnectivityInfo型のサブプロパティ（全1件）：PrivateRouteServerPeerings（必須・List<String>）。HostInfoForCreate型のサブプロパティ（全5件）：DedicatedHostId（String）、HostName（必須・String）、InstanceType（必須・String）、KeyName（必須・String）、PlacementGroupId（String）。InitialVlanInfo型のサブプロパティ（全1件）：Cidr（必須・String）。InitialVlans型のサブプロパティ（全12件）：EdgeVTep（必須・InitialVlanInfo）、ExpansionVlan1（必須・InitialVlanInfo）、ExpansionVlan2（必須・InitialVlanInfo）、Hcx（必須・InitialVlanInfo）、HcxNetworkAclId（String）、IsHcxPublic（Boolean）、NsxUpLink（必須・InitialVlanInfo）、VMotion（必須・InitialVlanInfo）、VSan（必須・InitialVlanInfo）、VTep（必須・InitialVlanInfo）、VmManagement（必須・InitialVlanInfo）、VmkManagement（必須・InitialVlanInfo）。LicenseInfo型のサブプロパティ（全2件）：SolutionKey（必須・String）、VsanKey（必須・String）。Secret型のサブプロパティ（全1件）：SecretArn（String）。ServiceAccessSecurityGroups型のサブプロパティ（全1件）：SecurityGroups（List<String>）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。VcfHostnames型のサブプロパティ（全9件）：CloudBuilder（必須・String）、Nsx（必須・String）、NsxEdge1（必須・String）、NsxEdge2（必須・String）、NsxManager1（必須・String）、NsxManager2（必須・String）、NsxManager3（必須・String）、SddcManager（必須・String）、VCenter（必須・String）。",
  "example": "Environment:\n  Type: AWS::EVS::Environment\n  Properties:\n    ServiceAccessSubnetId: \"example\"\n    TermsAccepted: true\n    VcfVersion: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-evs-environment.html"
 },
 {
  "name": "AWS::FinSpace::Environment",
  "category": "AWS::FinSpace",
  "syntax": "Type: AWS::FinSpace::Environment",
  "description": "AWS::FinSpace::Environment を作成するリソースタイプです。全プロパティ（全7件）：Description（String）、FederationMode（String）、FederationParameters（FederationParameters）、KmsKeyId（String）、Name（必須・String）、SuperuserParameters（SuperuserParameters）、Tags（List<Tag>）。AttributeMapItems型のサブプロパティ（全2件）：Key（String）、Value（String）。FederationParameters型のサブプロパティ（全6件）：ApplicationCallBackURL（String）、AttributeMap（List<AttributeMapItems>）、FederationProviderName（String）、FederationURN（String）、SamlMetadataDocument（String）、SamlMetadataURL（String）。SuperuserParameters型のサブプロパティ（全3件）：EmailAddress（String）、FirstName（String）、LastName（String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Environment:\n  Type: AWS::FinSpace::Environment\n  Properties:\n    Name: \"example\"\n    Description: \"example\"\n    FederationMode: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-finspace-environment.html"
 },
 {
  "name": "AWS::Interconnect::Connection",
  "category": "AWS::Interconnect",
  "syntax": "Type: AWS::Interconnect::Connection",
  "description": "AWS::Interconnect::Connection を作成するリソースタイプです。全プロパティ（全7件）：ActivationKey（String）、AttachPoint（必須・AttachPoint）、Bandwidth（String）、Description（String）、EnvironmentId（String）、RemoteAccount（RemoteAccount）、Tags（List<Tag>）。AttachPoint型のサブプロパティ（全2件）：Arn（String）、DirectConnectGateway（String）。Provider型のサブプロパティ（全2件）：CloudServiceProvider（String）、LastMileProvider（String）。RemoteAccount型のサブプロパティ（全1件）：Identifier（必須・String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Connection:\n  Type: AWS::Interconnect::Connection\n  Properties:\n    AttachPoint: {}\n    ActivationKey: \"example\"\n    Bandwidth: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-interconnect-connection.html"
 },
 {
  "name": "AWS::KendraRanking::ExecutionPlan",
  "category": "AWS::KendraRanking",
  "syntax": "Type: AWS::KendraRanking::ExecutionPlan",
  "description": "AWS::KendraRanking::ExecutionPlan を作成するリソースタイプです。全プロパティ（全4件）：CapacityUnits（CapacityUnitsConfiguration）、Description（String）、Name（必須・String）、Tags（List<Tag>）。CapacityUnitsConfiguration型のサブプロパティ（全1件）：RescoreCapacityUnits（必須・Integer）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "ExecutionPlan:\n  Type: AWS::KendraRanking::ExecutionPlan\n  Properties:\n    Name: \"example\"\n    CapacityUnits: {}\n    Description: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-kendraranking-executionplan.html"
 },
 {
  "name": "AWS::LookoutEquipment::InferenceScheduler",
  "category": "AWS::LookoutEquipment",
  "syntax": "Type: AWS::LookoutEquipment::InferenceScheduler",
  "description": "AWS::LookoutEquipment::InferenceScheduler を作成するリソースタイプです。全プロパティ（全9件）：DataDelayOffsetInMinutes（Integer）、DataInputConfiguration（必須・DataInputConfiguration）、DataOutputConfiguration（必須・DataOutputConfiguration）、DataUploadFrequency（必須・String）、InferenceSchedulerName（String）、ModelName（必須・String）、RoleArn（必須・String）、ServerSideKmsKeyId（String）、Tags（List<Tag>）。DataInputConfiguration型のサブプロパティ（全3件）：InferenceInputNameConfiguration（InputNameConfiguration）、InputTimeZoneOffset（String）、S3InputConfiguration（必須・S3InputConfiguration）。DataOutputConfiguration型のサブプロパティ（全2件）：KmsKeyId（String）、S3OutputConfiguration（必須・S3OutputConfiguration）。InputNameConfiguration型のサブプロパティ（全2件）：ComponentTimestampDelimiter（String）、TimestampFormat（String）。S3InputConfiguration型のサブプロパティ（全2件）：Bucket（必須・String）、Prefix（String）。S3OutputConfiguration型のサブプロパティ（全2件）：Bucket（必須・String）、Prefix（String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "InferenceScheduler:\n  Type: AWS::LookoutEquipment::InferenceScheduler\n  Properties:\n    DataInputConfiguration: {}\n    DataOutputConfiguration: {}\n    DataUploadFrequency: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-lookoutequipment-inferencescheduler.html"
 },
 {
  "name": "AWS::MediaStore::Container",
  "category": "AWS::MediaStore",
  "syntax": "Type: AWS::MediaStore::Container",
  "description": "AWS::MediaStore::Container を作成するリソースタイプです。全プロパティ（全7件）：AccessLoggingEnabled（Boolean）、ContainerName（必須・String）、CorsPolicy（List<CorsRule>）、LifecyclePolicy（String）、MetricPolicy（MetricPolicy）、Policy（String）、Tags（List<Tag>）。CorsRule型のサブプロパティ（全5件）：AllowedHeaders（List<String>）、AllowedMethods（List<String>）、AllowedOrigins（List<String>）、ExposeHeaders（List<String>）、MaxAgeSeconds（Integer）。MetricPolicy型のサブプロパティ（全2件）：ContainerLevelMetrics（必須・String）、MetricPolicyRules（List<MetricPolicyRule>）。MetricPolicyRule型のサブプロパティ（全2件）：ObjectGroup（必須・String）、ObjectGroupName（必須・String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Container:\n  Type: AWS::MediaStore::Container\n  Properties:\n    ContainerName: \"example\"\n    AccessLoggingEnabled: true\n    CorsPolicy: []",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-mediastore-container.html"
 },
 {
  "name": "AWS::PricingPlanManager::Subscription",
  "category": "AWS::PricingPlanManager",
  "syntax": "Type: AWS::PricingPlanManager::Subscription",
  "description": "AWS::PricingPlanManager::Subscription を作成するリソースタイプです。全プロパティ（全4件）：PlanFamily（必須・String）、PlanTier（必須・String）、ResourceArns（必須・List<String>）、UsageLevel（String）。",
  "example": "Subscription:\n  Type: AWS::PricingPlanManager::Subscription\n  Properties:\n    PlanFamily: \"example\"\n    PlanTier: \"example\"\n    ResourceArns: []",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-pricingplanmanager-subscription.html"
 },
 {
  "name": "AWS::SDB::Domain",
  "category": "AWS::SDB",
  "syntax": "Type: AWS::SDB::Domain",
  "description": "AWS::SDB::Domain を作成するリソースタイプです。全プロパティ（全1件）：Description（String）。",
  "example": "Domain:\n  Type: AWS::SDB::Domain\n  Properties:\n    Description: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-sdb-domain.html"
 },
 {
  "name": "AWS::SystemsManagerSAP::Application",
  "category": "AWS::SystemsManagerSAP",
  "syntax": "Type: AWS::SystemsManagerSAP::Application",
  "description": "AWS::SystemsManagerSAP::Application を作成するリソースタイプです。全プロパティ（全9件）：ApplicationId（必須・String）、ApplicationType（必須・String）、ComponentsInfo（List<ComponentInfo>）、Credentials（List<Credential>）、DatabaseArn（String）、Instances（List<String>）、SapInstanceNumber（String）、Sid（String）、Tags（List<Tag>）。ComponentInfo型のサブプロパティ（全3件）：ComponentType（String）、Ec2InstanceId（String）、Sid（String）。Credential型のサブプロパティ（全3件）：CredentialType（String）、DatabaseName（String）、SecretId（String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Application:\n  Type: AWS::SystemsManagerSAP::Application\n  Properties:\n    ApplicationId: \"example\"\n    ApplicationType: \"example\"\n    ComponentsInfo: []",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-systemsmanagersap-application.html"
 },
 {
  "name": "AWS::WorkSpacesThinClient::Environment",
  "category": "AWS::WorkSpacesThinClient",
  "syntax": "Type: AWS::WorkSpacesThinClient::Environment",
  "description": "AWS::WorkSpacesThinClient::Environment を作成するリソースタイプです。全プロパティ（全10件）：DesiredSoftwareSetId（String）、DesktopArn（必須・String）、DesktopEndpoint（String）、DeviceCreationTags（List<Tag>）、KmsKeyArn（String）、MaintenanceWindow（MaintenanceWindow）、Name（String）、SoftwareSetUpdateMode（String）、SoftwareSetUpdateSchedule（String）、Tags（List<Tag>）。MaintenanceWindow型のサブプロパティ（全7件）：ApplyTimeOf（String）、DaysOfTheWeek（List<String>）、EndTimeHour（Integer）、EndTimeMinute（Integer）、StartTimeHour（Integer）、StartTimeMinute（Integer）、Type（必須・String）。Tag型のサブプロパティ（全2件）：Key（必須・String）、Value（必須・String）。",
  "example": "Environment:\n  Type: AWS::WorkSpacesThinClient::Environment\n  Properties:\n    DesktopArn: \"example\"\n    DesiredSoftwareSetId: \"example\"\n    DesktopEndpoint: \"example\"",
  "caution": "",
  "status": "supported",
  "returns": "",
  "source": "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-workspacesthinclient-environment.html"
 }
];
