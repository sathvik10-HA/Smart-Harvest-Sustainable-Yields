import { CreateFarmData, CreateFarmVariables, UpdateFarmData, UpdateFarmVariables, DeleteFarmData, DeleteFarmVariables, CreateZoneData, CreateZoneVariables, UpdateZoneData, UpdateZoneVariables, DeleteZoneData, DeleteZoneVariables, CreateSensorData, CreateSensorVariables, UpdateSensorData, UpdateSensorVariables, DeleteSensorData, DeleteSensorVariables, CreateHarvestTaskData, CreateHarvestTaskVariables, UpdateHarvestTaskData, UpdateHarvestTaskVariables, DeleteHarvestTaskData, DeleteHarvestTaskVariables, CreateYieldRecordData, CreateYieldRecordVariables, UpdateYieldRecordData, UpdateYieldRecordVariables, DeleteYieldRecordData, DeleteYieldRecordVariables, GetFarmData, GetFarmVariables, ListFarmsData, GetZoneData, GetZoneVariables, ListZonesData, GetSensorData, GetSensorVariables, ListSensorsData, GetHarvestTaskData, GetHarvestTaskVariables, ListHarvestTasksData, GetYieldRecordData, GetYieldRecordVariables, ListYieldRecordsData } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateFarm(options?: useDataConnectMutationOptions<CreateFarmData, FirebaseError, CreateFarmVariables>): UseDataConnectMutationResult<CreateFarmData, CreateFarmVariables>;
export function useCreateFarm(dc: DataConnect, options?: useDataConnectMutationOptions<CreateFarmData, FirebaseError, CreateFarmVariables>): UseDataConnectMutationResult<CreateFarmData, CreateFarmVariables>;

export function useUpdateFarm(options?: useDataConnectMutationOptions<UpdateFarmData, FirebaseError, UpdateFarmVariables>): UseDataConnectMutationResult<UpdateFarmData, UpdateFarmVariables>;
export function useUpdateFarm(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateFarmData, FirebaseError, UpdateFarmVariables>): UseDataConnectMutationResult<UpdateFarmData, UpdateFarmVariables>;

export function useDeleteFarm(options?: useDataConnectMutationOptions<DeleteFarmData, FirebaseError, DeleteFarmVariables>): UseDataConnectMutationResult<DeleteFarmData, DeleteFarmVariables>;
export function useDeleteFarm(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteFarmData, FirebaseError, DeleteFarmVariables>): UseDataConnectMutationResult<DeleteFarmData, DeleteFarmVariables>;

export function useCreateZone(options?: useDataConnectMutationOptions<CreateZoneData, FirebaseError, CreateZoneVariables>): UseDataConnectMutationResult<CreateZoneData, CreateZoneVariables>;
export function useCreateZone(dc: DataConnect, options?: useDataConnectMutationOptions<CreateZoneData, FirebaseError, CreateZoneVariables>): UseDataConnectMutationResult<CreateZoneData, CreateZoneVariables>;

export function useUpdateZone(options?: useDataConnectMutationOptions<UpdateZoneData, FirebaseError, UpdateZoneVariables>): UseDataConnectMutationResult<UpdateZoneData, UpdateZoneVariables>;
export function useUpdateZone(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateZoneData, FirebaseError, UpdateZoneVariables>): UseDataConnectMutationResult<UpdateZoneData, UpdateZoneVariables>;

export function useDeleteZone(options?: useDataConnectMutationOptions<DeleteZoneData, FirebaseError, DeleteZoneVariables>): UseDataConnectMutationResult<DeleteZoneData, DeleteZoneVariables>;
export function useDeleteZone(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteZoneData, FirebaseError, DeleteZoneVariables>): UseDataConnectMutationResult<DeleteZoneData, DeleteZoneVariables>;

export function useCreateSensor(options?: useDataConnectMutationOptions<CreateSensorData, FirebaseError, CreateSensorVariables>): UseDataConnectMutationResult<CreateSensorData, CreateSensorVariables>;
export function useCreateSensor(dc: DataConnect, options?: useDataConnectMutationOptions<CreateSensorData, FirebaseError, CreateSensorVariables>): UseDataConnectMutationResult<CreateSensorData, CreateSensorVariables>;

export function useUpdateSensor(options?: useDataConnectMutationOptions<UpdateSensorData, FirebaseError, UpdateSensorVariables>): UseDataConnectMutationResult<UpdateSensorData, UpdateSensorVariables>;
export function useUpdateSensor(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateSensorData, FirebaseError, UpdateSensorVariables>): UseDataConnectMutationResult<UpdateSensorData, UpdateSensorVariables>;

export function useDeleteSensor(options?: useDataConnectMutationOptions<DeleteSensorData, FirebaseError, DeleteSensorVariables>): UseDataConnectMutationResult<DeleteSensorData, DeleteSensorVariables>;
export function useDeleteSensor(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteSensorData, FirebaseError, DeleteSensorVariables>): UseDataConnectMutationResult<DeleteSensorData, DeleteSensorVariables>;

export function useCreateHarvestTask(options?: useDataConnectMutationOptions<CreateHarvestTaskData, FirebaseError, CreateHarvestTaskVariables>): UseDataConnectMutationResult<CreateHarvestTaskData, CreateHarvestTaskVariables>;
export function useCreateHarvestTask(dc: DataConnect, options?: useDataConnectMutationOptions<CreateHarvestTaskData, FirebaseError, CreateHarvestTaskVariables>): UseDataConnectMutationResult<CreateHarvestTaskData, CreateHarvestTaskVariables>;

export function useUpdateHarvestTask(options?: useDataConnectMutationOptions<UpdateHarvestTaskData, FirebaseError, UpdateHarvestTaskVariables>): UseDataConnectMutationResult<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;
export function useUpdateHarvestTask(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateHarvestTaskData, FirebaseError, UpdateHarvestTaskVariables>): UseDataConnectMutationResult<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;

export function useDeleteHarvestTask(options?: useDataConnectMutationOptions<DeleteHarvestTaskData, FirebaseError, DeleteHarvestTaskVariables>): UseDataConnectMutationResult<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;
export function useDeleteHarvestTask(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteHarvestTaskData, FirebaseError, DeleteHarvestTaskVariables>): UseDataConnectMutationResult<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;

export function useCreateYieldRecord(options?: useDataConnectMutationOptions<CreateYieldRecordData, FirebaseError, CreateYieldRecordVariables>): UseDataConnectMutationResult<CreateYieldRecordData, CreateYieldRecordVariables>;
export function useCreateYieldRecord(dc: DataConnect, options?: useDataConnectMutationOptions<CreateYieldRecordData, FirebaseError, CreateYieldRecordVariables>): UseDataConnectMutationResult<CreateYieldRecordData, CreateYieldRecordVariables>;

export function useUpdateYieldRecord(options?: useDataConnectMutationOptions<UpdateYieldRecordData, FirebaseError, UpdateYieldRecordVariables>): UseDataConnectMutationResult<UpdateYieldRecordData, UpdateYieldRecordVariables>;
export function useUpdateYieldRecord(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateYieldRecordData, FirebaseError, UpdateYieldRecordVariables>): UseDataConnectMutationResult<UpdateYieldRecordData, UpdateYieldRecordVariables>;

export function useDeleteYieldRecord(options?: useDataConnectMutationOptions<DeleteYieldRecordData, FirebaseError, DeleteYieldRecordVariables>): UseDataConnectMutationResult<DeleteYieldRecordData, DeleteYieldRecordVariables>;
export function useDeleteYieldRecord(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteYieldRecordData, FirebaseError, DeleteYieldRecordVariables>): UseDataConnectMutationResult<DeleteYieldRecordData, DeleteYieldRecordVariables>;

export function useGetFarm(vars: GetFarmVariables, options?: useDataConnectQueryOptions<GetFarmData>): UseDataConnectQueryResult<GetFarmData, GetFarmVariables>;
export function useGetFarm(dc: DataConnect, vars: GetFarmVariables, options?: useDataConnectQueryOptions<GetFarmData>): UseDataConnectQueryResult<GetFarmData, GetFarmVariables>;

export function useListFarms(options?: useDataConnectQueryOptions<ListFarmsData>): UseDataConnectQueryResult<ListFarmsData, undefined>;
export function useListFarms(dc: DataConnect, options?: useDataConnectQueryOptions<ListFarmsData>): UseDataConnectQueryResult<ListFarmsData, undefined>;

export function useGetZone(vars: GetZoneVariables, options?: useDataConnectQueryOptions<GetZoneData>): UseDataConnectQueryResult<GetZoneData, GetZoneVariables>;
export function useGetZone(dc: DataConnect, vars: GetZoneVariables, options?: useDataConnectQueryOptions<GetZoneData>): UseDataConnectQueryResult<GetZoneData, GetZoneVariables>;

export function useListZones(options?: useDataConnectQueryOptions<ListZonesData>): UseDataConnectQueryResult<ListZonesData, undefined>;
export function useListZones(dc: DataConnect, options?: useDataConnectQueryOptions<ListZonesData>): UseDataConnectQueryResult<ListZonesData, undefined>;

export function useGetSensor(vars: GetSensorVariables, options?: useDataConnectQueryOptions<GetSensorData>): UseDataConnectQueryResult<GetSensorData, GetSensorVariables>;
export function useGetSensor(dc: DataConnect, vars: GetSensorVariables, options?: useDataConnectQueryOptions<GetSensorData>): UseDataConnectQueryResult<GetSensorData, GetSensorVariables>;

export function useListSensors(options?: useDataConnectQueryOptions<ListSensorsData>): UseDataConnectQueryResult<ListSensorsData, undefined>;
export function useListSensors(dc: DataConnect, options?: useDataConnectQueryOptions<ListSensorsData>): UseDataConnectQueryResult<ListSensorsData, undefined>;

export function useGetHarvestTask(vars: GetHarvestTaskVariables, options?: useDataConnectQueryOptions<GetHarvestTaskData>): UseDataConnectQueryResult<GetHarvestTaskData, GetHarvestTaskVariables>;
export function useGetHarvestTask(dc: DataConnect, vars: GetHarvestTaskVariables, options?: useDataConnectQueryOptions<GetHarvestTaskData>): UseDataConnectQueryResult<GetHarvestTaskData, GetHarvestTaskVariables>;

export function useListHarvestTasks(options?: useDataConnectQueryOptions<ListHarvestTasksData>): UseDataConnectQueryResult<ListHarvestTasksData, undefined>;
export function useListHarvestTasks(dc: DataConnect, options?: useDataConnectQueryOptions<ListHarvestTasksData>): UseDataConnectQueryResult<ListHarvestTasksData, undefined>;

export function useGetYieldRecord(vars: GetYieldRecordVariables, options?: useDataConnectQueryOptions<GetYieldRecordData>): UseDataConnectQueryResult<GetYieldRecordData, GetYieldRecordVariables>;
export function useGetYieldRecord(dc: DataConnect, vars: GetYieldRecordVariables, options?: useDataConnectQueryOptions<GetYieldRecordData>): UseDataConnectQueryResult<GetYieldRecordData, GetYieldRecordVariables>;

export function useListYieldRecords(options?: useDataConnectQueryOptions<ListYieldRecordsData>): UseDataConnectQueryResult<ListYieldRecordsData, undefined>;
export function useListYieldRecords(dc: DataConnect, options?: useDataConnectQueryOptions<ListYieldRecordsData>): UseDataConnectQueryResult<ListYieldRecordsData, undefined>;
