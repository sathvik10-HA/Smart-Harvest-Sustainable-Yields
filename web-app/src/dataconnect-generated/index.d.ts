import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, ExecuteQueryOptions, MutationRef, MutationPromise, DataConnectSettings } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;
export const dataConnectSettings: DataConnectSettings;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface CreateFarmData {
  farm_insert: Farm_Key;
}

export interface CreateFarmVariables {
  name: string;
  locationCoordinates: string;
  totalAreaSize?: number | null;
  contactEmail?: string | null;
}

export interface CreateHarvestTaskData {
  harvestTask_insert: HarvestTask_Key;
}

export interface CreateHarvestTaskVariables {
  status: string;
  date: DateString;
  zoneId: UUIDString;
  assignedTeamName?: string | null;
  yieldWeight?: number | null;
}

export interface CreateSensorData {
  sensor_insert: Sensor_Key;
}

export interface CreateSensorVariables {
  type: string;
  val: number;
  zoneId: UUIDString;
  battery?: number | null;
  status?: string | null;
}

export interface CreateYieldRecordData {
  yieldRecord_insert: YieldRecord_Key;
}

export interface CreateYieldRecordVariables {
  time: TimestampString;
  weight: number;
  grade: string;
  taskId: UUIDString;
  notes?: string | null;
  storageUnitId?: string | null;
}

export interface CreateZoneData {
  zone_insert: Zone_Key;
}

export interface CreateZoneVariables {
  name: string;
  cropType: string;
  score: number;
  farmId: UUIDString;
}

export interface DeleteFarmData {
  farm_delete?: Farm_Key | null;
}

export interface DeleteFarmVariables {
  id: UUIDString;
}

export interface DeleteHarvestTaskData {
  harvestTask_delete?: HarvestTask_Key | null;
}

export interface DeleteHarvestTaskVariables {
  id: UUIDString;
}

export interface DeleteSensorData {
  sensor_delete?: Sensor_Key | null;
}

export interface DeleteSensorVariables {
  id: UUIDString;
}

export interface DeleteYieldRecordData {
  yieldRecord_delete?: YieldRecord_Key | null;
}

export interface DeleteYieldRecordVariables {
  id: UUIDString;
}

export interface DeleteZoneData {
  zone_delete?: Zone_Key | null;
}

export interface DeleteZoneVariables {
  id: UUIDString;
}

export interface Farm_Key {
  id: UUIDString;
  __typename?: 'Farm_Key';
}

export interface GetFarmData {
  farm?: {
    id: UUIDString;
    name: string;
    locationCoordinates: string;
    totalAreaSize?: number | null;
    contactEmail?: string | null;
  } & Farm_Key;
}

export interface GetFarmVariables {
  id: UUIDString;
}

export interface GetHarvestTaskData {
  harvestTask?: {
    id: UUIDString;
    status: string;
    scheduledDate: DateString;
    assignedTeamName?: string | null;
    yieldWeight?: number | null;
    zone: {
      id: UUIDString;
      name: string;
    } & Zone_Key;
  } & HarvestTask_Key;
}

export interface GetHarvestTaskVariables {
  id: UUIDString;
}

export interface GetSensorData {
  sensor?: {
    id: UUIDString;
    sensorType: string;
    lastReadingValue: number;
    batteryLevel?: number | null;
    status?: string | null;
    zone: {
      id: UUIDString;
      name: string;
    } & Zone_Key;
  } & Sensor_Key;
}

export interface GetSensorVariables {
  id: UUIDString;
}

export interface GetYieldRecordData {
  yieldRecord?: {
    id: UUIDString;
    timestamp: TimestampString;
    totalWeight: number;
    qualityGrade: string;
    notes?: string | null;
    storageUnitId?: string | null;
    harvestTask: {
      id: UUIDString;
      status: string;
    } & HarvestTask_Key;
  } & YieldRecord_Key;
}

export interface GetYieldRecordVariables {
  id: UUIDString;
}

export interface GetZoneData {
  zone?: {
    id: UUIDString;
    name: string;
    cropType: string;
    currentMaturityScore: number;
    farm: {
      id: UUIDString;
      name: string;
    } & Farm_Key;
  } & Zone_Key;
}

export interface GetZoneVariables {
  id: UUIDString;
}

export interface HarvestTask_Key {
  id: UUIDString;
  __typename?: 'HarvestTask_Key';
}

export interface ListFarmsData {
  farms: ({
    id: UUIDString;
    name: string;
    locationCoordinates: string;
    totalAreaSize?: number | null;
    contactEmail?: string | null;
  } & Farm_Key)[];
}

export interface ListHarvestTasksData {
  harvestTasks: ({
    id: UUIDString;
    status: string;
    scheduledDate: DateString;
    assignedTeamName?: string | null;
    yieldWeight?: number | null;
  } & HarvestTask_Key)[];
}

export interface ListSensorsData {
  sensors: ({
    id: UUIDString;
    sensorType: string;
    lastReadingValue: number;
    batteryLevel?: number | null;
    status?: string | null;
  } & Sensor_Key)[];
}

export interface ListYieldRecordsData {
  yieldRecords: ({
    id: UUIDString;
    timestamp: TimestampString;
    totalWeight: number;
    qualityGrade: string;
    notes?: string | null;
    storageUnitId?: string | null;
  } & YieldRecord_Key)[];
}

export interface ListZonesData {
  zones: ({
    id: UUIDString;
    name: string;
    cropType: string;
    currentMaturityScore: number;
  } & Zone_Key)[];
}

export interface Sensor_Key {
  id: UUIDString;
  __typename?: 'Sensor_Key';
}

export interface UpdateFarmData {
  farm_update?: Farm_Key | null;
}

export interface UpdateFarmVariables {
  id: UUIDString;
  name?: string | null;
  locationCoordinates?: string | null;
  totalAreaSize?: number | null;
  contactEmail?: string | null;
}

export interface UpdateHarvestTaskData {
  harvestTask_update?: HarvestTask_Key | null;
}

export interface UpdateHarvestTaskVariables {
  id: UUIDString;
  status?: string | null;
  scheduledDate?: DateString | null;
  assignedTeamName?: string | null;
  yieldWeight?: number | null;
}

export interface UpdateSensorData {
  sensor_update?: Sensor_Key | null;
}

export interface UpdateSensorVariables {
  id: UUIDString;
  lastReadingValue?: number | null;
  batteryLevel?: number | null;
  status?: string | null;
}

export interface UpdateYieldRecordData {
  yieldRecord_update?: YieldRecord_Key | null;
}

export interface UpdateYieldRecordVariables {
  id: UUIDString;
  totalWeight?: number | null;
  qualityGrade?: string | null;
  notes?: string | null;
  storageUnitId?: string | null;
}

export interface UpdateZoneData {
  zone_update?: Zone_Key | null;
}

export interface UpdateZoneVariables {
  id: UUIDString;
  name?: string | null;
  cropType?: string | null;
  score?: number | null;
}

export interface YieldRecord_Key {
  id: UUIDString;
  __typename?: 'YieldRecord_Key';
}

export interface Zone_Key {
  id: UUIDString;
  __typename?: 'Zone_Key';
}

interface CreateFarmRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateFarmVariables): MutationRef<CreateFarmData, CreateFarmVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateFarmVariables): MutationRef<CreateFarmData, CreateFarmVariables>;
  operationName: string;
}
export const createFarmRef: CreateFarmRef;

export function createFarm(vars: CreateFarmVariables): MutationPromise<CreateFarmData, CreateFarmVariables>;
export function createFarm(dc: DataConnect, vars: CreateFarmVariables): MutationPromise<CreateFarmData, CreateFarmVariables>;

interface UpdateFarmRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateFarmVariables): MutationRef<UpdateFarmData, UpdateFarmVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateFarmVariables): MutationRef<UpdateFarmData, UpdateFarmVariables>;
  operationName: string;
}
export const updateFarmRef: UpdateFarmRef;

export function updateFarm(vars: UpdateFarmVariables): MutationPromise<UpdateFarmData, UpdateFarmVariables>;
export function updateFarm(dc: DataConnect, vars: UpdateFarmVariables): MutationPromise<UpdateFarmData, UpdateFarmVariables>;

interface DeleteFarmRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteFarmVariables): MutationRef<DeleteFarmData, DeleteFarmVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteFarmVariables): MutationRef<DeleteFarmData, DeleteFarmVariables>;
  operationName: string;
}
export const deleteFarmRef: DeleteFarmRef;

export function deleteFarm(vars: DeleteFarmVariables): MutationPromise<DeleteFarmData, DeleteFarmVariables>;
export function deleteFarm(dc: DataConnect, vars: DeleteFarmVariables): MutationPromise<DeleteFarmData, DeleteFarmVariables>;

interface CreateZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
  operationName: string;
}
export const createZoneRef: CreateZoneRef;

export function createZone(vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;
export function createZone(dc: DataConnect, vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;

interface UpdateZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
  operationName: string;
}
export const updateZoneRef: UpdateZoneRef;

export function updateZone(vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;
export function updateZone(dc: DataConnect, vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;

interface DeleteZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
  operationName: string;
}
export const deleteZoneRef: DeleteZoneRef;

export function deleteZone(vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;
export function deleteZone(dc: DataConnect, vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;

interface CreateSensorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateSensorVariables): MutationRef<CreateSensorData, CreateSensorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateSensorVariables): MutationRef<CreateSensorData, CreateSensorVariables>;
  operationName: string;
}
export const createSensorRef: CreateSensorRef;

export function createSensor(vars: CreateSensorVariables): MutationPromise<CreateSensorData, CreateSensorVariables>;
export function createSensor(dc: DataConnect, vars: CreateSensorVariables): MutationPromise<CreateSensorData, CreateSensorVariables>;

interface UpdateSensorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSensorVariables): MutationRef<UpdateSensorData, UpdateSensorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateSensorVariables): MutationRef<UpdateSensorData, UpdateSensorVariables>;
  operationName: string;
}
export const updateSensorRef: UpdateSensorRef;

export function updateSensor(vars: UpdateSensorVariables): MutationPromise<UpdateSensorData, UpdateSensorVariables>;
export function updateSensor(dc: DataConnect, vars: UpdateSensorVariables): MutationPromise<UpdateSensorData, UpdateSensorVariables>;

interface DeleteSensorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteSensorVariables): MutationRef<DeleteSensorData, DeleteSensorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteSensorVariables): MutationRef<DeleteSensorData, DeleteSensorVariables>;
  operationName: string;
}
export const deleteSensorRef: DeleteSensorRef;

export function deleteSensor(vars: DeleteSensorVariables): MutationPromise<DeleteSensorData, DeleteSensorVariables>;
export function deleteSensor(dc: DataConnect, vars: DeleteSensorVariables): MutationPromise<DeleteSensorData, DeleteSensorVariables>;

interface CreateHarvestTaskRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateHarvestTaskVariables): MutationRef<CreateHarvestTaskData, CreateHarvestTaskVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateHarvestTaskVariables): MutationRef<CreateHarvestTaskData, CreateHarvestTaskVariables>;
  operationName: string;
}
export const createHarvestTaskRef: CreateHarvestTaskRef;

export function createHarvestTask(vars: CreateHarvestTaskVariables): MutationPromise<CreateHarvestTaskData, CreateHarvestTaskVariables>;
export function createHarvestTask(dc: DataConnect, vars: CreateHarvestTaskVariables): MutationPromise<CreateHarvestTaskData, CreateHarvestTaskVariables>;

interface UpdateHarvestTaskRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateHarvestTaskVariables): MutationRef<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateHarvestTaskVariables): MutationRef<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;
  operationName: string;
}
export const updateHarvestTaskRef: UpdateHarvestTaskRef;

export function updateHarvestTask(vars: UpdateHarvestTaskVariables): MutationPromise<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;
export function updateHarvestTask(dc: DataConnect, vars: UpdateHarvestTaskVariables): MutationPromise<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;

interface DeleteHarvestTaskRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteHarvestTaskVariables): MutationRef<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteHarvestTaskVariables): MutationRef<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;
  operationName: string;
}
export const deleteHarvestTaskRef: DeleteHarvestTaskRef;

export function deleteHarvestTask(vars: DeleteHarvestTaskVariables): MutationPromise<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;
export function deleteHarvestTask(dc: DataConnect, vars: DeleteHarvestTaskVariables): MutationPromise<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;

interface CreateYieldRecordRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateYieldRecordVariables): MutationRef<CreateYieldRecordData, CreateYieldRecordVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateYieldRecordVariables): MutationRef<CreateYieldRecordData, CreateYieldRecordVariables>;
  operationName: string;
}
export const createYieldRecordRef: CreateYieldRecordRef;

export function createYieldRecord(vars: CreateYieldRecordVariables): MutationPromise<CreateYieldRecordData, CreateYieldRecordVariables>;
export function createYieldRecord(dc: DataConnect, vars: CreateYieldRecordVariables): MutationPromise<CreateYieldRecordData, CreateYieldRecordVariables>;

interface UpdateYieldRecordRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateYieldRecordVariables): MutationRef<UpdateYieldRecordData, UpdateYieldRecordVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateYieldRecordVariables): MutationRef<UpdateYieldRecordData, UpdateYieldRecordVariables>;
  operationName: string;
}
export const updateYieldRecordRef: UpdateYieldRecordRef;

export function updateYieldRecord(vars: UpdateYieldRecordVariables): MutationPromise<UpdateYieldRecordData, UpdateYieldRecordVariables>;
export function updateYieldRecord(dc: DataConnect, vars: UpdateYieldRecordVariables): MutationPromise<UpdateYieldRecordData, UpdateYieldRecordVariables>;

interface DeleteYieldRecordRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteYieldRecordVariables): MutationRef<DeleteYieldRecordData, DeleteYieldRecordVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteYieldRecordVariables): MutationRef<DeleteYieldRecordData, DeleteYieldRecordVariables>;
  operationName: string;
}
export const deleteYieldRecordRef: DeleteYieldRecordRef;

export function deleteYieldRecord(vars: DeleteYieldRecordVariables): MutationPromise<DeleteYieldRecordData, DeleteYieldRecordVariables>;
export function deleteYieldRecord(dc: DataConnect, vars: DeleteYieldRecordVariables): MutationPromise<DeleteYieldRecordData, DeleteYieldRecordVariables>;

interface GetFarmRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetFarmVariables): QueryRef<GetFarmData, GetFarmVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetFarmVariables): QueryRef<GetFarmData, GetFarmVariables>;
  operationName: string;
}
export const getFarmRef: GetFarmRef;

export function getFarm(vars: GetFarmVariables, options?: ExecuteQueryOptions): QueryPromise<GetFarmData, GetFarmVariables>;
export function getFarm(dc: DataConnect, vars: GetFarmVariables, options?: ExecuteQueryOptions): QueryPromise<GetFarmData, GetFarmVariables>;

interface ListFarmsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListFarmsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListFarmsData, undefined>;
  operationName: string;
}
export const listFarmsRef: ListFarmsRef;

export function listFarms(options?: ExecuteQueryOptions): QueryPromise<ListFarmsData, undefined>;
export function listFarms(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListFarmsData, undefined>;

interface GetZoneRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
  operationName: string;
}
export const getZoneRef: GetZoneRef;

export function getZone(vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;
export function getZone(dc: DataConnect, vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;

interface ListZonesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListZonesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListZonesData, undefined>;
  operationName: string;
}
export const listZonesRef: ListZonesRef;

export function listZones(options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;
export function listZones(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;

interface GetSensorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetSensorVariables): QueryRef<GetSensorData, GetSensorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetSensorVariables): QueryRef<GetSensorData, GetSensorVariables>;
  operationName: string;
}
export const getSensorRef: GetSensorRef;

export function getSensor(vars: GetSensorVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorData, GetSensorVariables>;
export function getSensor(dc: DataConnect, vars: GetSensorVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorData, GetSensorVariables>;

interface ListSensorsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListSensorsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListSensorsData, undefined>;
  operationName: string;
}
export const listSensorsRef: ListSensorsRef;

export function listSensors(options?: ExecuteQueryOptions): QueryPromise<ListSensorsData, undefined>;
export function listSensors(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListSensorsData, undefined>;

interface GetHarvestTaskRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetHarvestTaskVariables): QueryRef<GetHarvestTaskData, GetHarvestTaskVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetHarvestTaskVariables): QueryRef<GetHarvestTaskData, GetHarvestTaskVariables>;
  operationName: string;
}
export const getHarvestTaskRef: GetHarvestTaskRef;

export function getHarvestTask(vars: GetHarvestTaskVariables, options?: ExecuteQueryOptions): QueryPromise<GetHarvestTaskData, GetHarvestTaskVariables>;
export function getHarvestTask(dc: DataConnect, vars: GetHarvestTaskVariables, options?: ExecuteQueryOptions): QueryPromise<GetHarvestTaskData, GetHarvestTaskVariables>;

interface ListHarvestTasksRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListHarvestTasksData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListHarvestTasksData, undefined>;
  operationName: string;
}
export const listHarvestTasksRef: ListHarvestTasksRef;

export function listHarvestTasks(options?: ExecuteQueryOptions): QueryPromise<ListHarvestTasksData, undefined>;
export function listHarvestTasks(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListHarvestTasksData, undefined>;

interface GetYieldRecordRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetYieldRecordVariables): QueryRef<GetYieldRecordData, GetYieldRecordVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetYieldRecordVariables): QueryRef<GetYieldRecordData, GetYieldRecordVariables>;
  operationName: string;
}
export const getYieldRecordRef: GetYieldRecordRef;

export function getYieldRecord(vars: GetYieldRecordVariables, options?: ExecuteQueryOptions): QueryPromise<GetYieldRecordData, GetYieldRecordVariables>;
export function getYieldRecord(dc: DataConnect, vars: GetYieldRecordVariables, options?: ExecuteQueryOptions): QueryPromise<GetYieldRecordData, GetYieldRecordVariables>;

interface ListYieldRecordsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListYieldRecordsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListYieldRecordsData, undefined>;
  operationName: string;
}
export const listYieldRecordsRef: ListYieldRecordsRef;

export function listYieldRecords(options?: ExecuteQueryOptions): QueryPromise<ListYieldRecordsData, undefined>;
export function listYieldRecords(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListYieldRecordsData, undefined>;

