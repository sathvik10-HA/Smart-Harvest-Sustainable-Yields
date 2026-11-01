# Generated TypeScript README
This README will guide you through the process of using the generated JavaScript SDK package for the connector `example`. It will also provide examples on how to use your generated SDK to call your Data Connect queries and mutations.

**If you're looking for the `React README`, you can find it at [`dataconnect-generated/react/README.md`](./react/README.md)**

***NOTE:** This README is generated alongside the generated SDK. If you make changes to this file, they will be overwritten when the SDK is regenerated.*

# Table of Contents
- [**Overview**](#generated-javascript-readme)
- [**Accessing the connector**](#accessing-the-connector)
  - [*Connecting to the local Emulator*](#connecting-to-the-local-emulator)
- [**Queries**](#queries)
  - [*GetFarm*](#getfarm)
  - [*ListFarms*](#listfarms)
  - [*GetZone*](#getzone)
  - [*ListZones*](#listzones)
  - [*GetSensor*](#getsensor)
  - [*ListSensors*](#listsensors)
  - [*GetHarvestTask*](#getharvesttask)
  - [*ListHarvestTasks*](#listharvesttasks)
  - [*GetYieldRecord*](#getyieldrecord)
  - [*ListYieldRecords*](#listyieldrecords)
- [**Mutations**](#mutations)
  - [*CreateFarm*](#createfarm)
  - [*UpdateFarm*](#updatefarm)
  - [*DeleteFarm*](#deletefarm)
  - [*CreateZone*](#createzone)
  - [*UpdateZone*](#updatezone)
  - [*DeleteZone*](#deletezone)
  - [*CreateSensor*](#createsensor)
  - [*UpdateSensor*](#updatesensor)
  - [*DeleteSensor*](#deletesensor)
  - [*CreateHarvestTask*](#createharvesttask)
  - [*UpdateHarvestTask*](#updateharvesttask)
  - [*DeleteHarvestTask*](#deleteharvesttask)
  - [*CreateYieldRecord*](#createyieldrecord)
  - [*UpdateYieldRecord*](#updateyieldrecord)
  - [*DeleteYieldRecord*](#deleteyieldrecord)

# Accessing the connector
A connector is a collection of Queries and Mutations. One SDK is generated for each connector - this SDK is generated for the connector `example`. You can find more information about connectors in the [Data Connect documentation](https://firebase.google.com/docs/data-connect#how-does).

You can use this generated SDK by importing from the package `@dataconnect/generated` as shown below. Both CommonJS and ESM imports are supported.

You can also follow the instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#set-client).

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
```

## Connecting to the local Emulator
By default, the connector will connect to the production service.

To connect to the emulator, you can use the following code.
You can also follow the emulator instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#instrument-clients).

```typescript
import { connectDataConnectEmulator, getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
connectDataConnectEmulator(dataConnect, 'localhost', 9399);
```

After it's initialized, you can call your Data Connect [queries](#queries) and [mutations](#mutations) from your generated SDK.

# Queries

There are two ways to execute a Data Connect Query using the generated Web SDK:
- Using a Query Reference function, which returns a `QueryRef`
  - The `QueryRef` can be used as an argument to `executeQuery()`, which will execute the Query and return a `QueryPromise`
- Using an action shortcut function, which returns a `QueryPromise`
  - Calling the action shortcut function will execute the Query and return a `QueryPromise`

The following is true for both the action shortcut function and the `QueryRef` function:
- The `QueryPromise` returned will resolve to the result of the Query once it has finished executing
- If the Query accepts arguments, both the action shortcut function and the `QueryRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Query
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each query. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-queries).

## GetFarm
You can execute the `GetFarm` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getFarm(vars: GetFarmVariables, options?: ExecuteQueryOptions): QueryPromise<GetFarmData, GetFarmVariables>;

interface GetFarmRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetFarmVariables): QueryRef<GetFarmData, GetFarmVariables>;
}
export const getFarmRef: GetFarmRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getFarm(dc: DataConnect, vars: GetFarmVariables, options?: ExecuteQueryOptions): QueryPromise<GetFarmData, GetFarmVariables>;

interface GetFarmRef {
  ...
  (dc: DataConnect, vars: GetFarmVariables): QueryRef<GetFarmData, GetFarmVariables>;
}
export const getFarmRef: GetFarmRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getFarmRef:
```typescript
const name = getFarmRef.operationName;
console.log(name);
```

### Variables
The `GetFarm` query requires an argument of type `GetFarmVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetFarmVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetFarm` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetFarmData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetFarmData {
  farm?: {
    id: UUIDString;
    name: string;
    locationCoordinates: string;
    totalAreaSize?: number | null;
    contactEmail?: string | null;
  } & Farm_Key;
}
```
### Using `GetFarm`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getFarm, GetFarmVariables } from '@dataconnect/generated';

// The `GetFarm` query requires an argument of type `GetFarmVariables`:
const getFarmVars: GetFarmVariables = {
  id: ..., 
};

// Call the `getFarm()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getFarm(getFarmVars);
// Variables can be defined inline as well.
const { data } = await getFarm({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getFarm(dataConnect, getFarmVars);

console.log(data.farm);

// Or, you can use the `Promise` API.
getFarm(getFarmVars).then((response) => {
  const data = response.data;
  console.log(data.farm);
});
```

### Using `GetFarm`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getFarmRef, GetFarmVariables } from '@dataconnect/generated';

// The `GetFarm` query requires an argument of type `GetFarmVariables`:
const getFarmVars: GetFarmVariables = {
  id: ..., 
};

// Call the `getFarmRef()` function to get a reference to the query.
const ref = getFarmRef(getFarmVars);
// Variables can be defined inline as well.
const ref = getFarmRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getFarmRef(dataConnect, getFarmVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.farm);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.farm);
});
```

## ListFarms
You can execute the `ListFarms` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listFarms(options?: ExecuteQueryOptions): QueryPromise<ListFarmsData, undefined>;

interface ListFarmsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListFarmsData, undefined>;
}
export const listFarmsRef: ListFarmsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listFarms(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListFarmsData, undefined>;

interface ListFarmsRef {
  ...
  (dc: DataConnect): QueryRef<ListFarmsData, undefined>;
}
export const listFarmsRef: ListFarmsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listFarmsRef:
```typescript
const name = listFarmsRef.operationName;
console.log(name);
```

### Variables
The `ListFarms` query has no variables.
### Return Type
Recall that executing the `ListFarms` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListFarmsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListFarmsData {
  farms: ({
    id: UUIDString;
    name: string;
    locationCoordinates: string;
    totalAreaSize?: number | null;
    contactEmail?: string | null;
  } & Farm_Key)[];
}
```
### Using `ListFarms`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listFarms } from '@dataconnect/generated';


// Call the `listFarms()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listFarms();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listFarms(dataConnect);

console.log(data.farms);

// Or, you can use the `Promise` API.
listFarms().then((response) => {
  const data = response.data;
  console.log(data.farms);
});
```

### Using `ListFarms`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listFarmsRef } from '@dataconnect/generated';


// Call the `listFarmsRef()` function to get a reference to the query.
const ref = listFarmsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listFarmsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.farms);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.farms);
});
```

## GetZone
You can execute the `GetZone` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getZone(vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;

interface GetZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
}
export const getZoneRef: GetZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getZone(dc: DataConnect, vars: GetZoneVariables, options?: ExecuteQueryOptions): QueryPromise<GetZoneData, GetZoneVariables>;

interface GetZoneRef {
  ...
  (dc: DataConnect, vars: GetZoneVariables): QueryRef<GetZoneData, GetZoneVariables>;
}
export const getZoneRef: GetZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getZoneRef:
```typescript
const name = getZoneRef.operationName;
console.log(name);
```

### Variables
The `GetZone` query requires an argument of type `GetZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetZoneVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetZone` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `GetZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getZone, GetZoneVariables } from '@dataconnect/generated';

// The `GetZone` query requires an argument of type `GetZoneVariables`:
const getZoneVars: GetZoneVariables = {
  id: ..., 
};

// Call the `getZone()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getZone(getZoneVars);
// Variables can be defined inline as well.
const { data } = await getZone({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getZone(dataConnect, getZoneVars);

console.log(data.zone);

// Or, you can use the `Promise` API.
getZone(getZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone);
});
```

### Using `GetZone`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getZoneRef, GetZoneVariables } from '@dataconnect/generated';

// The `GetZone` query requires an argument of type `GetZoneVariables`:
const getZoneVars: GetZoneVariables = {
  id: ..., 
};

// Call the `getZoneRef()` function to get a reference to the query.
const ref = getZoneRef(getZoneVars);
// Variables can be defined inline as well.
const ref = getZoneRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getZoneRef(dataConnect, getZoneVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.zone);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.zone);
});
```

## ListZones
You can execute the `ListZones` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listZones(options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;

interface ListZonesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListZonesData, undefined>;
}
export const listZonesRef: ListZonesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listZones(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListZonesData, undefined>;

interface ListZonesRef {
  ...
  (dc: DataConnect): QueryRef<ListZonesData, undefined>;
}
export const listZonesRef: ListZonesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listZonesRef:
```typescript
const name = listZonesRef.operationName;
console.log(name);
```

### Variables
The `ListZones` query has no variables.
### Return Type
Recall that executing the `ListZones` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListZonesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListZonesData {
  zones: ({
    id: UUIDString;
    name: string;
    cropType: string;
    currentMaturityScore: number;
  } & Zone_Key)[];
}
```
### Using `ListZones`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listZones } from '@dataconnect/generated';


// Call the `listZones()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listZones();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listZones(dataConnect);

console.log(data.zones);

// Or, you can use the `Promise` API.
listZones().then((response) => {
  const data = response.data;
  console.log(data.zones);
});
```

### Using `ListZones`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listZonesRef } from '@dataconnect/generated';


// Call the `listZonesRef()` function to get a reference to the query.
const ref = listZonesRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listZonesRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.zones);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.zones);
});
```

## GetSensor
You can execute the `GetSensor` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getSensor(vars: GetSensorVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorData, GetSensorVariables>;

interface GetSensorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetSensorVariables): QueryRef<GetSensorData, GetSensorVariables>;
}
export const getSensorRef: GetSensorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getSensor(dc: DataConnect, vars: GetSensorVariables, options?: ExecuteQueryOptions): QueryPromise<GetSensorData, GetSensorVariables>;

interface GetSensorRef {
  ...
  (dc: DataConnect, vars: GetSensorVariables): QueryRef<GetSensorData, GetSensorVariables>;
}
export const getSensorRef: GetSensorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getSensorRef:
```typescript
const name = getSensorRef.operationName;
console.log(name);
```

### Variables
The `GetSensor` query requires an argument of type `GetSensorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetSensorVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetSensor` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetSensorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `GetSensor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getSensor, GetSensorVariables } from '@dataconnect/generated';

// The `GetSensor` query requires an argument of type `GetSensorVariables`:
const getSensorVars: GetSensorVariables = {
  id: ..., 
};

// Call the `getSensor()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getSensor(getSensorVars);
// Variables can be defined inline as well.
const { data } = await getSensor({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getSensor(dataConnect, getSensorVars);

console.log(data.sensor);

// Or, you can use the `Promise` API.
getSensor(getSensorVars).then((response) => {
  const data = response.data;
  console.log(data.sensor);
});
```

### Using `GetSensor`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getSensorRef, GetSensorVariables } from '@dataconnect/generated';

// The `GetSensor` query requires an argument of type `GetSensorVariables`:
const getSensorVars: GetSensorVariables = {
  id: ..., 
};

// Call the `getSensorRef()` function to get a reference to the query.
const ref = getSensorRef(getSensorVars);
// Variables can be defined inline as well.
const ref = getSensorRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getSensorRef(dataConnect, getSensorVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.sensor);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.sensor);
});
```

## ListSensors
You can execute the `ListSensors` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listSensors(options?: ExecuteQueryOptions): QueryPromise<ListSensorsData, undefined>;

interface ListSensorsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListSensorsData, undefined>;
}
export const listSensorsRef: ListSensorsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listSensors(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListSensorsData, undefined>;

interface ListSensorsRef {
  ...
  (dc: DataConnect): QueryRef<ListSensorsData, undefined>;
}
export const listSensorsRef: ListSensorsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listSensorsRef:
```typescript
const name = listSensorsRef.operationName;
console.log(name);
```

### Variables
The `ListSensors` query has no variables.
### Return Type
Recall that executing the `ListSensors` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListSensorsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListSensorsData {
  sensors: ({
    id: UUIDString;
    sensorType: string;
    lastReadingValue: number;
    batteryLevel?: number | null;
    status?: string | null;
  } & Sensor_Key)[];
}
```
### Using `ListSensors`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listSensors } from '@dataconnect/generated';


// Call the `listSensors()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listSensors();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listSensors(dataConnect);

console.log(data.sensors);

// Or, you can use the `Promise` API.
listSensors().then((response) => {
  const data = response.data;
  console.log(data.sensors);
});
```

### Using `ListSensors`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listSensorsRef } from '@dataconnect/generated';


// Call the `listSensorsRef()` function to get a reference to the query.
const ref = listSensorsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listSensorsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.sensors);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.sensors);
});
```

## GetHarvestTask
You can execute the `GetHarvestTask` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getHarvestTask(vars: GetHarvestTaskVariables, options?: ExecuteQueryOptions): QueryPromise<GetHarvestTaskData, GetHarvestTaskVariables>;

interface GetHarvestTaskRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetHarvestTaskVariables): QueryRef<GetHarvestTaskData, GetHarvestTaskVariables>;
}
export const getHarvestTaskRef: GetHarvestTaskRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getHarvestTask(dc: DataConnect, vars: GetHarvestTaskVariables, options?: ExecuteQueryOptions): QueryPromise<GetHarvestTaskData, GetHarvestTaskVariables>;

interface GetHarvestTaskRef {
  ...
  (dc: DataConnect, vars: GetHarvestTaskVariables): QueryRef<GetHarvestTaskData, GetHarvestTaskVariables>;
}
export const getHarvestTaskRef: GetHarvestTaskRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getHarvestTaskRef:
```typescript
const name = getHarvestTaskRef.operationName;
console.log(name);
```

### Variables
The `GetHarvestTask` query requires an argument of type `GetHarvestTaskVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetHarvestTaskVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetHarvestTask` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetHarvestTaskData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `GetHarvestTask`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getHarvestTask, GetHarvestTaskVariables } from '@dataconnect/generated';

// The `GetHarvestTask` query requires an argument of type `GetHarvestTaskVariables`:
const getHarvestTaskVars: GetHarvestTaskVariables = {
  id: ..., 
};

// Call the `getHarvestTask()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getHarvestTask(getHarvestTaskVars);
// Variables can be defined inline as well.
const { data } = await getHarvestTask({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getHarvestTask(dataConnect, getHarvestTaskVars);

console.log(data.harvestTask);

// Or, you can use the `Promise` API.
getHarvestTask(getHarvestTaskVars).then((response) => {
  const data = response.data;
  console.log(data.harvestTask);
});
```

### Using `GetHarvestTask`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getHarvestTaskRef, GetHarvestTaskVariables } from '@dataconnect/generated';

// The `GetHarvestTask` query requires an argument of type `GetHarvestTaskVariables`:
const getHarvestTaskVars: GetHarvestTaskVariables = {
  id: ..., 
};

// Call the `getHarvestTaskRef()` function to get a reference to the query.
const ref = getHarvestTaskRef(getHarvestTaskVars);
// Variables can be defined inline as well.
const ref = getHarvestTaskRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getHarvestTaskRef(dataConnect, getHarvestTaskVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.harvestTask);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.harvestTask);
});
```

## ListHarvestTasks
You can execute the `ListHarvestTasks` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listHarvestTasks(options?: ExecuteQueryOptions): QueryPromise<ListHarvestTasksData, undefined>;

interface ListHarvestTasksRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListHarvestTasksData, undefined>;
}
export const listHarvestTasksRef: ListHarvestTasksRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listHarvestTasks(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListHarvestTasksData, undefined>;

interface ListHarvestTasksRef {
  ...
  (dc: DataConnect): QueryRef<ListHarvestTasksData, undefined>;
}
export const listHarvestTasksRef: ListHarvestTasksRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listHarvestTasksRef:
```typescript
const name = listHarvestTasksRef.operationName;
console.log(name);
```

### Variables
The `ListHarvestTasks` query has no variables.
### Return Type
Recall that executing the `ListHarvestTasks` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListHarvestTasksData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListHarvestTasksData {
  harvestTasks: ({
    id: UUIDString;
    status: string;
    scheduledDate: DateString;
    assignedTeamName?: string | null;
    yieldWeight?: number | null;
  } & HarvestTask_Key)[];
}
```
### Using `ListHarvestTasks`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listHarvestTasks } from '@dataconnect/generated';


// Call the `listHarvestTasks()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listHarvestTasks();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listHarvestTasks(dataConnect);

console.log(data.harvestTasks);

// Or, you can use the `Promise` API.
listHarvestTasks().then((response) => {
  const data = response.data;
  console.log(data.harvestTasks);
});
```

### Using `ListHarvestTasks`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listHarvestTasksRef } from '@dataconnect/generated';


// Call the `listHarvestTasksRef()` function to get a reference to the query.
const ref = listHarvestTasksRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listHarvestTasksRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.harvestTasks);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.harvestTasks);
});
```

## GetYieldRecord
You can execute the `GetYieldRecord` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getYieldRecord(vars: GetYieldRecordVariables, options?: ExecuteQueryOptions): QueryPromise<GetYieldRecordData, GetYieldRecordVariables>;

interface GetYieldRecordRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetYieldRecordVariables): QueryRef<GetYieldRecordData, GetYieldRecordVariables>;
}
export const getYieldRecordRef: GetYieldRecordRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getYieldRecord(dc: DataConnect, vars: GetYieldRecordVariables, options?: ExecuteQueryOptions): QueryPromise<GetYieldRecordData, GetYieldRecordVariables>;

interface GetYieldRecordRef {
  ...
  (dc: DataConnect, vars: GetYieldRecordVariables): QueryRef<GetYieldRecordData, GetYieldRecordVariables>;
}
export const getYieldRecordRef: GetYieldRecordRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getYieldRecordRef:
```typescript
const name = getYieldRecordRef.operationName;
console.log(name);
```

### Variables
The `GetYieldRecord` query requires an argument of type `GetYieldRecordVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetYieldRecordVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetYieldRecord` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetYieldRecordData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `GetYieldRecord`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getYieldRecord, GetYieldRecordVariables } from '@dataconnect/generated';

// The `GetYieldRecord` query requires an argument of type `GetYieldRecordVariables`:
const getYieldRecordVars: GetYieldRecordVariables = {
  id: ..., 
};

// Call the `getYieldRecord()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getYieldRecord(getYieldRecordVars);
// Variables can be defined inline as well.
const { data } = await getYieldRecord({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getYieldRecord(dataConnect, getYieldRecordVars);

console.log(data.yieldRecord);

// Or, you can use the `Promise` API.
getYieldRecord(getYieldRecordVars).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord);
});
```

### Using `GetYieldRecord`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getYieldRecordRef, GetYieldRecordVariables } from '@dataconnect/generated';

// The `GetYieldRecord` query requires an argument of type `GetYieldRecordVariables`:
const getYieldRecordVars: GetYieldRecordVariables = {
  id: ..., 
};

// Call the `getYieldRecordRef()` function to get a reference to the query.
const ref = getYieldRecordRef(getYieldRecordVars);
// Variables can be defined inline as well.
const ref = getYieldRecordRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getYieldRecordRef(dataConnect, getYieldRecordVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.yieldRecord);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord);
});
```

## ListYieldRecords
You can execute the `ListYieldRecords` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listYieldRecords(options?: ExecuteQueryOptions): QueryPromise<ListYieldRecordsData, undefined>;

interface ListYieldRecordsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListYieldRecordsData, undefined>;
}
export const listYieldRecordsRef: ListYieldRecordsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listYieldRecords(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListYieldRecordsData, undefined>;

interface ListYieldRecordsRef {
  ...
  (dc: DataConnect): QueryRef<ListYieldRecordsData, undefined>;
}
export const listYieldRecordsRef: ListYieldRecordsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listYieldRecordsRef:
```typescript
const name = listYieldRecordsRef.operationName;
console.log(name);
```

### Variables
The `ListYieldRecords` query has no variables.
### Return Type
Recall that executing the `ListYieldRecords` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListYieldRecordsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `ListYieldRecords`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listYieldRecords } from '@dataconnect/generated';


// Call the `listYieldRecords()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listYieldRecords();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listYieldRecords(dataConnect);

console.log(data.yieldRecords);

// Or, you can use the `Promise` API.
listYieldRecords().then((response) => {
  const data = response.data;
  console.log(data.yieldRecords);
});
```

### Using `ListYieldRecords`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listYieldRecordsRef } from '@dataconnect/generated';


// Call the `listYieldRecordsRef()` function to get a reference to the query.
const ref = listYieldRecordsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listYieldRecordsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.yieldRecords);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.yieldRecords);
});
```

# Mutations

There are two ways to execute a Data Connect Mutation using the generated Web SDK:
- Using a Mutation Reference function, which returns a `MutationRef`
  - The `MutationRef` can be used as an argument to `executeMutation()`, which will execute the Mutation and return a `MutationPromise`
- Using an action shortcut function, which returns a `MutationPromise`
  - Calling the action shortcut function will execute the Mutation and return a `MutationPromise`

The following is true for both the action shortcut function and the `MutationRef` function:
- The `MutationPromise` returned will resolve to the result of the Mutation once it has finished executing
- If the Mutation accepts arguments, both the action shortcut function and the `MutationRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Mutation
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each mutation. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-mutations).

## CreateFarm
You can execute the `CreateFarm` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createFarm(vars: CreateFarmVariables): MutationPromise<CreateFarmData, CreateFarmVariables>;

interface CreateFarmRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateFarmVariables): MutationRef<CreateFarmData, CreateFarmVariables>;
}
export const createFarmRef: CreateFarmRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createFarm(dc: DataConnect, vars: CreateFarmVariables): MutationPromise<CreateFarmData, CreateFarmVariables>;

interface CreateFarmRef {
  ...
  (dc: DataConnect, vars: CreateFarmVariables): MutationRef<CreateFarmData, CreateFarmVariables>;
}
export const createFarmRef: CreateFarmRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createFarmRef:
```typescript
const name = createFarmRef.operationName;
console.log(name);
```

### Variables
The `CreateFarm` mutation requires an argument of type `CreateFarmVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateFarmVariables {
  name: string;
  locationCoordinates: string;
  totalAreaSize?: number | null;
  contactEmail?: string | null;
}
```
### Return Type
Recall that executing the `CreateFarm` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateFarmData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateFarmData {
  farm_insert: Farm_Key;
}
```
### Using `CreateFarm`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createFarm, CreateFarmVariables } from '@dataconnect/generated';

// The `CreateFarm` mutation requires an argument of type `CreateFarmVariables`:
const createFarmVars: CreateFarmVariables = {
  name: ..., 
  locationCoordinates: ..., 
  totalAreaSize: ..., // optional
  contactEmail: ..., // optional
};

// Call the `createFarm()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createFarm(createFarmVars);
// Variables can be defined inline as well.
const { data } = await createFarm({ name: ..., locationCoordinates: ..., totalAreaSize: ..., contactEmail: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createFarm(dataConnect, createFarmVars);

console.log(data.farm_insert);

// Or, you can use the `Promise` API.
createFarm(createFarmVars).then((response) => {
  const data = response.data;
  console.log(data.farm_insert);
});
```

### Using `CreateFarm`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createFarmRef, CreateFarmVariables } from '@dataconnect/generated';

// The `CreateFarm` mutation requires an argument of type `CreateFarmVariables`:
const createFarmVars: CreateFarmVariables = {
  name: ..., 
  locationCoordinates: ..., 
  totalAreaSize: ..., // optional
  contactEmail: ..., // optional
};

// Call the `createFarmRef()` function to get a reference to the mutation.
const ref = createFarmRef(createFarmVars);
// Variables can be defined inline as well.
const ref = createFarmRef({ name: ..., locationCoordinates: ..., totalAreaSize: ..., contactEmail: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createFarmRef(dataConnect, createFarmVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.farm_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.farm_insert);
});
```

## UpdateFarm
You can execute the `UpdateFarm` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateFarm(vars: UpdateFarmVariables): MutationPromise<UpdateFarmData, UpdateFarmVariables>;

interface UpdateFarmRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateFarmVariables): MutationRef<UpdateFarmData, UpdateFarmVariables>;
}
export const updateFarmRef: UpdateFarmRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateFarm(dc: DataConnect, vars: UpdateFarmVariables): MutationPromise<UpdateFarmData, UpdateFarmVariables>;

interface UpdateFarmRef {
  ...
  (dc: DataConnect, vars: UpdateFarmVariables): MutationRef<UpdateFarmData, UpdateFarmVariables>;
}
export const updateFarmRef: UpdateFarmRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateFarmRef:
```typescript
const name = updateFarmRef.operationName;
console.log(name);
```

### Variables
The `UpdateFarm` mutation requires an argument of type `UpdateFarmVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateFarmVariables {
  id: UUIDString;
  name?: string | null;
  locationCoordinates?: string | null;
  totalAreaSize?: number | null;
  contactEmail?: string | null;
}
```
### Return Type
Recall that executing the `UpdateFarm` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateFarmData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateFarmData {
  farm_update?: Farm_Key | null;
}
```
### Using `UpdateFarm`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateFarm, UpdateFarmVariables } from '@dataconnect/generated';

// The `UpdateFarm` mutation requires an argument of type `UpdateFarmVariables`:
const updateFarmVars: UpdateFarmVariables = {
  id: ..., 
  name: ..., // optional
  locationCoordinates: ..., // optional
  totalAreaSize: ..., // optional
  contactEmail: ..., // optional
};

// Call the `updateFarm()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateFarm(updateFarmVars);
// Variables can be defined inline as well.
const { data } = await updateFarm({ id: ..., name: ..., locationCoordinates: ..., totalAreaSize: ..., contactEmail: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateFarm(dataConnect, updateFarmVars);

console.log(data.farm_update);

// Or, you can use the `Promise` API.
updateFarm(updateFarmVars).then((response) => {
  const data = response.data;
  console.log(data.farm_update);
});
```

### Using `UpdateFarm`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateFarmRef, UpdateFarmVariables } from '@dataconnect/generated';

// The `UpdateFarm` mutation requires an argument of type `UpdateFarmVariables`:
const updateFarmVars: UpdateFarmVariables = {
  id: ..., 
  name: ..., // optional
  locationCoordinates: ..., // optional
  totalAreaSize: ..., // optional
  contactEmail: ..., // optional
};

// Call the `updateFarmRef()` function to get a reference to the mutation.
const ref = updateFarmRef(updateFarmVars);
// Variables can be defined inline as well.
const ref = updateFarmRef({ id: ..., name: ..., locationCoordinates: ..., totalAreaSize: ..., contactEmail: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateFarmRef(dataConnect, updateFarmVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.farm_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.farm_update);
});
```

## DeleteFarm
You can execute the `DeleteFarm` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteFarm(vars: DeleteFarmVariables): MutationPromise<DeleteFarmData, DeleteFarmVariables>;

interface DeleteFarmRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteFarmVariables): MutationRef<DeleteFarmData, DeleteFarmVariables>;
}
export const deleteFarmRef: DeleteFarmRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteFarm(dc: DataConnect, vars: DeleteFarmVariables): MutationPromise<DeleteFarmData, DeleteFarmVariables>;

interface DeleteFarmRef {
  ...
  (dc: DataConnect, vars: DeleteFarmVariables): MutationRef<DeleteFarmData, DeleteFarmVariables>;
}
export const deleteFarmRef: DeleteFarmRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteFarmRef:
```typescript
const name = deleteFarmRef.operationName;
console.log(name);
```

### Variables
The `DeleteFarm` mutation requires an argument of type `DeleteFarmVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteFarmVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteFarm` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteFarmData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteFarmData {
  farm_delete?: Farm_Key | null;
}
```
### Using `DeleteFarm`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteFarm, DeleteFarmVariables } from '@dataconnect/generated';

// The `DeleteFarm` mutation requires an argument of type `DeleteFarmVariables`:
const deleteFarmVars: DeleteFarmVariables = {
  id: ..., 
};

// Call the `deleteFarm()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteFarm(deleteFarmVars);
// Variables can be defined inline as well.
const { data } = await deleteFarm({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteFarm(dataConnect, deleteFarmVars);

console.log(data.farm_delete);

// Or, you can use the `Promise` API.
deleteFarm(deleteFarmVars).then((response) => {
  const data = response.data;
  console.log(data.farm_delete);
});
```

### Using `DeleteFarm`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteFarmRef, DeleteFarmVariables } from '@dataconnect/generated';

// The `DeleteFarm` mutation requires an argument of type `DeleteFarmVariables`:
const deleteFarmVars: DeleteFarmVariables = {
  id: ..., 
};

// Call the `deleteFarmRef()` function to get a reference to the mutation.
const ref = deleteFarmRef(deleteFarmVars);
// Variables can be defined inline as well.
const ref = deleteFarmRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteFarmRef(dataConnect, deleteFarmVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.farm_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.farm_delete);
});
```

## CreateZone
You can execute the `CreateZone` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createZone(vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;

interface CreateZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
}
export const createZoneRef: CreateZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createZone(dc: DataConnect, vars: CreateZoneVariables): MutationPromise<CreateZoneData, CreateZoneVariables>;

interface CreateZoneRef {
  ...
  (dc: DataConnect, vars: CreateZoneVariables): MutationRef<CreateZoneData, CreateZoneVariables>;
}
export const createZoneRef: CreateZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createZoneRef:
```typescript
const name = createZoneRef.operationName;
console.log(name);
```

### Variables
The `CreateZone` mutation requires an argument of type `CreateZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateZoneVariables {
  name: string;
  cropType: string;
  score: number;
  farmId: UUIDString;
}
```
### Return Type
Recall that executing the `CreateZone` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateZoneData {
  zone_insert: Zone_Key;
}
```
### Using `CreateZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createZone, CreateZoneVariables } from '@dataconnect/generated';

// The `CreateZone` mutation requires an argument of type `CreateZoneVariables`:
const createZoneVars: CreateZoneVariables = {
  name: ..., 
  cropType: ..., 
  score: ..., 
  farmId: ..., 
};

// Call the `createZone()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createZone(createZoneVars);
// Variables can be defined inline as well.
const { data } = await createZone({ name: ..., cropType: ..., score: ..., farmId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createZone(dataConnect, createZoneVars);

console.log(data.zone_insert);

// Or, you can use the `Promise` API.
createZone(createZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone_insert);
});
```

### Using `CreateZone`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createZoneRef, CreateZoneVariables } from '@dataconnect/generated';

// The `CreateZone` mutation requires an argument of type `CreateZoneVariables`:
const createZoneVars: CreateZoneVariables = {
  name: ..., 
  cropType: ..., 
  score: ..., 
  farmId: ..., 
};

// Call the `createZoneRef()` function to get a reference to the mutation.
const ref = createZoneRef(createZoneVars);
// Variables can be defined inline as well.
const ref = createZoneRef({ name: ..., cropType: ..., score: ..., farmId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createZoneRef(dataConnect, createZoneVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.zone_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.zone_insert);
});
```

## UpdateZone
You can execute the `UpdateZone` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateZone(vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;

interface UpdateZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
}
export const updateZoneRef: UpdateZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateZone(dc: DataConnect, vars: UpdateZoneVariables): MutationPromise<UpdateZoneData, UpdateZoneVariables>;

interface UpdateZoneRef {
  ...
  (dc: DataConnect, vars: UpdateZoneVariables): MutationRef<UpdateZoneData, UpdateZoneVariables>;
}
export const updateZoneRef: UpdateZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateZoneRef:
```typescript
const name = updateZoneRef.operationName;
console.log(name);
```

### Variables
The `UpdateZone` mutation requires an argument of type `UpdateZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateZoneVariables {
  id: UUIDString;
  name?: string | null;
  cropType?: string | null;
  score?: number | null;
}
```
### Return Type
Recall that executing the `UpdateZone` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateZoneData {
  zone_update?: Zone_Key | null;
}
```
### Using `UpdateZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateZone, UpdateZoneVariables } from '@dataconnect/generated';

// The `UpdateZone` mutation requires an argument of type `UpdateZoneVariables`:
const updateZoneVars: UpdateZoneVariables = {
  id: ..., 
  name: ..., // optional
  cropType: ..., // optional
  score: ..., // optional
};

// Call the `updateZone()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateZone(updateZoneVars);
// Variables can be defined inline as well.
const { data } = await updateZone({ id: ..., name: ..., cropType: ..., score: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateZone(dataConnect, updateZoneVars);

console.log(data.zone_update);

// Or, you can use the `Promise` API.
updateZone(updateZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone_update);
});
```

### Using `UpdateZone`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateZoneRef, UpdateZoneVariables } from '@dataconnect/generated';

// The `UpdateZone` mutation requires an argument of type `UpdateZoneVariables`:
const updateZoneVars: UpdateZoneVariables = {
  id: ..., 
  name: ..., // optional
  cropType: ..., // optional
  score: ..., // optional
};

// Call the `updateZoneRef()` function to get a reference to the mutation.
const ref = updateZoneRef(updateZoneVars);
// Variables can be defined inline as well.
const ref = updateZoneRef({ id: ..., name: ..., cropType: ..., score: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateZoneRef(dataConnect, updateZoneVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.zone_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.zone_update);
});
```

## DeleteZone
You can execute the `DeleteZone` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteZone(vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;

interface DeleteZoneRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
}
export const deleteZoneRef: DeleteZoneRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteZone(dc: DataConnect, vars: DeleteZoneVariables): MutationPromise<DeleteZoneData, DeleteZoneVariables>;

interface DeleteZoneRef {
  ...
  (dc: DataConnect, vars: DeleteZoneVariables): MutationRef<DeleteZoneData, DeleteZoneVariables>;
}
export const deleteZoneRef: DeleteZoneRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteZoneRef:
```typescript
const name = deleteZoneRef.operationName;
console.log(name);
```

### Variables
The `DeleteZone` mutation requires an argument of type `DeleteZoneVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteZoneVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteZone` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteZoneData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteZoneData {
  zone_delete?: Zone_Key | null;
}
```
### Using `DeleteZone`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteZone, DeleteZoneVariables } from '@dataconnect/generated';

// The `DeleteZone` mutation requires an argument of type `DeleteZoneVariables`:
const deleteZoneVars: DeleteZoneVariables = {
  id: ..., 
};

// Call the `deleteZone()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteZone(deleteZoneVars);
// Variables can be defined inline as well.
const { data } = await deleteZone({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteZone(dataConnect, deleteZoneVars);

console.log(data.zone_delete);

// Or, you can use the `Promise` API.
deleteZone(deleteZoneVars).then((response) => {
  const data = response.data;
  console.log(data.zone_delete);
});
```

### Using `DeleteZone`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteZoneRef, DeleteZoneVariables } from '@dataconnect/generated';

// The `DeleteZone` mutation requires an argument of type `DeleteZoneVariables`:
const deleteZoneVars: DeleteZoneVariables = {
  id: ..., 
};

// Call the `deleteZoneRef()` function to get a reference to the mutation.
const ref = deleteZoneRef(deleteZoneVars);
// Variables can be defined inline as well.
const ref = deleteZoneRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteZoneRef(dataConnect, deleteZoneVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.zone_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.zone_delete);
});
```

## CreateSensor
You can execute the `CreateSensor` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createSensor(vars: CreateSensorVariables): MutationPromise<CreateSensorData, CreateSensorVariables>;

interface CreateSensorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateSensorVariables): MutationRef<CreateSensorData, CreateSensorVariables>;
}
export const createSensorRef: CreateSensorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createSensor(dc: DataConnect, vars: CreateSensorVariables): MutationPromise<CreateSensorData, CreateSensorVariables>;

interface CreateSensorRef {
  ...
  (dc: DataConnect, vars: CreateSensorVariables): MutationRef<CreateSensorData, CreateSensorVariables>;
}
export const createSensorRef: CreateSensorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createSensorRef:
```typescript
const name = createSensorRef.operationName;
console.log(name);
```

### Variables
The `CreateSensor` mutation requires an argument of type `CreateSensorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateSensorVariables {
  type: string;
  val: number;
  zoneId: UUIDString;
  battery?: number | null;
  status?: string | null;
}
```
### Return Type
Recall that executing the `CreateSensor` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateSensorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateSensorData {
  sensor_insert: Sensor_Key;
}
```
### Using `CreateSensor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createSensor, CreateSensorVariables } from '@dataconnect/generated';

// The `CreateSensor` mutation requires an argument of type `CreateSensorVariables`:
const createSensorVars: CreateSensorVariables = {
  type: ..., 
  val: ..., 
  zoneId: ..., 
  battery: ..., // optional
  status: ..., // optional
};

// Call the `createSensor()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createSensor(createSensorVars);
// Variables can be defined inline as well.
const { data } = await createSensor({ type: ..., val: ..., zoneId: ..., battery: ..., status: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createSensor(dataConnect, createSensorVars);

console.log(data.sensor_insert);

// Or, you can use the `Promise` API.
createSensor(createSensorVars).then((response) => {
  const data = response.data;
  console.log(data.sensor_insert);
});
```

### Using `CreateSensor`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createSensorRef, CreateSensorVariables } from '@dataconnect/generated';

// The `CreateSensor` mutation requires an argument of type `CreateSensorVariables`:
const createSensorVars: CreateSensorVariables = {
  type: ..., 
  val: ..., 
  zoneId: ..., 
  battery: ..., // optional
  status: ..., // optional
};

// Call the `createSensorRef()` function to get a reference to the mutation.
const ref = createSensorRef(createSensorVars);
// Variables can be defined inline as well.
const ref = createSensorRef({ type: ..., val: ..., zoneId: ..., battery: ..., status: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createSensorRef(dataConnect, createSensorVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.sensor_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.sensor_insert);
});
```

## UpdateSensor
You can execute the `UpdateSensor` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateSensor(vars: UpdateSensorVariables): MutationPromise<UpdateSensorData, UpdateSensorVariables>;

interface UpdateSensorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSensorVariables): MutationRef<UpdateSensorData, UpdateSensorVariables>;
}
export const updateSensorRef: UpdateSensorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateSensor(dc: DataConnect, vars: UpdateSensorVariables): MutationPromise<UpdateSensorData, UpdateSensorVariables>;

interface UpdateSensorRef {
  ...
  (dc: DataConnect, vars: UpdateSensorVariables): MutationRef<UpdateSensorData, UpdateSensorVariables>;
}
export const updateSensorRef: UpdateSensorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateSensorRef:
```typescript
const name = updateSensorRef.operationName;
console.log(name);
```

### Variables
The `UpdateSensor` mutation requires an argument of type `UpdateSensorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateSensorVariables {
  id: UUIDString;
  lastReadingValue?: number | null;
  batteryLevel?: number | null;
  status?: string | null;
}
```
### Return Type
Recall that executing the `UpdateSensor` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateSensorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateSensorData {
  sensor_update?: Sensor_Key | null;
}
```
### Using `UpdateSensor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateSensor, UpdateSensorVariables } from '@dataconnect/generated';

// The `UpdateSensor` mutation requires an argument of type `UpdateSensorVariables`:
const updateSensorVars: UpdateSensorVariables = {
  id: ..., 
  lastReadingValue: ..., // optional
  batteryLevel: ..., // optional
  status: ..., // optional
};

// Call the `updateSensor()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateSensor(updateSensorVars);
// Variables can be defined inline as well.
const { data } = await updateSensor({ id: ..., lastReadingValue: ..., batteryLevel: ..., status: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateSensor(dataConnect, updateSensorVars);

console.log(data.sensor_update);

// Or, you can use the `Promise` API.
updateSensor(updateSensorVars).then((response) => {
  const data = response.data;
  console.log(data.sensor_update);
});
```

### Using `UpdateSensor`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateSensorRef, UpdateSensorVariables } from '@dataconnect/generated';

// The `UpdateSensor` mutation requires an argument of type `UpdateSensorVariables`:
const updateSensorVars: UpdateSensorVariables = {
  id: ..., 
  lastReadingValue: ..., // optional
  batteryLevel: ..., // optional
  status: ..., // optional
};

// Call the `updateSensorRef()` function to get a reference to the mutation.
const ref = updateSensorRef(updateSensorVars);
// Variables can be defined inline as well.
const ref = updateSensorRef({ id: ..., lastReadingValue: ..., batteryLevel: ..., status: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateSensorRef(dataConnect, updateSensorVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.sensor_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.sensor_update);
});
```

## DeleteSensor
You can execute the `DeleteSensor` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteSensor(vars: DeleteSensorVariables): MutationPromise<DeleteSensorData, DeleteSensorVariables>;

interface DeleteSensorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteSensorVariables): MutationRef<DeleteSensorData, DeleteSensorVariables>;
}
export const deleteSensorRef: DeleteSensorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteSensor(dc: DataConnect, vars: DeleteSensorVariables): MutationPromise<DeleteSensorData, DeleteSensorVariables>;

interface DeleteSensorRef {
  ...
  (dc: DataConnect, vars: DeleteSensorVariables): MutationRef<DeleteSensorData, DeleteSensorVariables>;
}
export const deleteSensorRef: DeleteSensorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteSensorRef:
```typescript
const name = deleteSensorRef.operationName;
console.log(name);
```

### Variables
The `DeleteSensor` mutation requires an argument of type `DeleteSensorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteSensorVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteSensor` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteSensorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteSensorData {
  sensor_delete?: Sensor_Key | null;
}
```
### Using `DeleteSensor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteSensor, DeleteSensorVariables } from '@dataconnect/generated';

// The `DeleteSensor` mutation requires an argument of type `DeleteSensorVariables`:
const deleteSensorVars: DeleteSensorVariables = {
  id: ..., 
};

// Call the `deleteSensor()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteSensor(deleteSensorVars);
// Variables can be defined inline as well.
const { data } = await deleteSensor({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteSensor(dataConnect, deleteSensorVars);

console.log(data.sensor_delete);

// Or, you can use the `Promise` API.
deleteSensor(deleteSensorVars).then((response) => {
  const data = response.data;
  console.log(data.sensor_delete);
});
```

### Using `DeleteSensor`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteSensorRef, DeleteSensorVariables } from '@dataconnect/generated';

// The `DeleteSensor` mutation requires an argument of type `DeleteSensorVariables`:
const deleteSensorVars: DeleteSensorVariables = {
  id: ..., 
};

// Call the `deleteSensorRef()` function to get a reference to the mutation.
const ref = deleteSensorRef(deleteSensorVars);
// Variables can be defined inline as well.
const ref = deleteSensorRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteSensorRef(dataConnect, deleteSensorVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.sensor_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.sensor_delete);
});
```

## CreateHarvestTask
You can execute the `CreateHarvestTask` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createHarvestTask(vars: CreateHarvestTaskVariables): MutationPromise<CreateHarvestTaskData, CreateHarvestTaskVariables>;

interface CreateHarvestTaskRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateHarvestTaskVariables): MutationRef<CreateHarvestTaskData, CreateHarvestTaskVariables>;
}
export const createHarvestTaskRef: CreateHarvestTaskRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createHarvestTask(dc: DataConnect, vars: CreateHarvestTaskVariables): MutationPromise<CreateHarvestTaskData, CreateHarvestTaskVariables>;

interface CreateHarvestTaskRef {
  ...
  (dc: DataConnect, vars: CreateHarvestTaskVariables): MutationRef<CreateHarvestTaskData, CreateHarvestTaskVariables>;
}
export const createHarvestTaskRef: CreateHarvestTaskRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createHarvestTaskRef:
```typescript
const name = createHarvestTaskRef.operationName;
console.log(name);
```

### Variables
The `CreateHarvestTask` mutation requires an argument of type `CreateHarvestTaskVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateHarvestTaskVariables {
  status: string;
  date: DateString;
  zoneId: UUIDString;
  assignedTeamName?: string | null;
  yieldWeight?: number | null;
}
```
### Return Type
Recall that executing the `CreateHarvestTask` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateHarvestTaskData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateHarvestTaskData {
  harvestTask_insert: HarvestTask_Key;
}
```
### Using `CreateHarvestTask`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createHarvestTask, CreateHarvestTaskVariables } from '@dataconnect/generated';

// The `CreateHarvestTask` mutation requires an argument of type `CreateHarvestTaskVariables`:
const createHarvestTaskVars: CreateHarvestTaskVariables = {
  status: ..., 
  date: ..., 
  zoneId: ..., 
  assignedTeamName: ..., // optional
  yieldWeight: ..., // optional
};

// Call the `createHarvestTask()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createHarvestTask(createHarvestTaskVars);
// Variables can be defined inline as well.
const { data } = await createHarvestTask({ status: ..., date: ..., zoneId: ..., assignedTeamName: ..., yieldWeight: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createHarvestTask(dataConnect, createHarvestTaskVars);

console.log(data.harvestTask_insert);

// Or, you can use the `Promise` API.
createHarvestTask(createHarvestTaskVars).then((response) => {
  const data = response.data;
  console.log(data.harvestTask_insert);
});
```

### Using `CreateHarvestTask`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createHarvestTaskRef, CreateHarvestTaskVariables } from '@dataconnect/generated';

// The `CreateHarvestTask` mutation requires an argument of type `CreateHarvestTaskVariables`:
const createHarvestTaskVars: CreateHarvestTaskVariables = {
  status: ..., 
  date: ..., 
  zoneId: ..., 
  assignedTeamName: ..., // optional
  yieldWeight: ..., // optional
};

// Call the `createHarvestTaskRef()` function to get a reference to the mutation.
const ref = createHarvestTaskRef(createHarvestTaskVars);
// Variables can be defined inline as well.
const ref = createHarvestTaskRef({ status: ..., date: ..., zoneId: ..., assignedTeamName: ..., yieldWeight: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createHarvestTaskRef(dataConnect, createHarvestTaskVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.harvestTask_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.harvestTask_insert);
});
```

## UpdateHarvestTask
You can execute the `UpdateHarvestTask` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateHarvestTask(vars: UpdateHarvestTaskVariables): MutationPromise<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;

interface UpdateHarvestTaskRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateHarvestTaskVariables): MutationRef<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;
}
export const updateHarvestTaskRef: UpdateHarvestTaskRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateHarvestTask(dc: DataConnect, vars: UpdateHarvestTaskVariables): MutationPromise<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;

interface UpdateHarvestTaskRef {
  ...
  (dc: DataConnect, vars: UpdateHarvestTaskVariables): MutationRef<UpdateHarvestTaskData, UpdateHarvestTaskVariables>;
}
export const updateHarvestTaskRef: UpdateHarvestTaskRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateHarvestTaskRef:
```typescript
const name = updateHarvestTaskRef.operationName;
console.log(name);
```

### Variables
The `UpdateHarvestTask` mutation requires an argument of type `UpdateHarvestTaskVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateHarvestTaskVariables {
  id: UUIDString;
  status?: string | null;
  scheduledDate?: DateString | null;
  assignedTeamName?: string | null;
  yieldWeight?: number | null;
}
```
### Return Type
Recall that executing the `UpdateHarvestTask` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateHarvestTaskData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateHarvestTaskData {
  harvestTask_update?: HarvestTask_Key | null;
}
```
### Using `UpdateHarvestTask`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateHarvestTask, UpdateHarvestTaskVariables } from '@dataconnect/generated';

// The `UpdateHarvestTask` mutation requires an argument of type `UpdateHarvestTaskVariables`:
const updateHarvestTaskVars: UpdateHarvestTaskVariables = {
  id: ..., 
  status: ..., // optional
  scheduledDate: ..., // optional
  assignedTeamName: ..., // optional
  yieldWeight: ..., // optional
};

// Call the `updateHarvestTask()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateHarvestTask(updateHarvestTaskVars);
// Variables can be defined inline as well.
const { data } = await updateHarvestTask({ id: ..., status: ..., scheduledDate: ..., assignedTeamName: ..., yieldWeight: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateHarvestTask(dataConnect, updateHarvestTaskVars);

console.log(data.harvestTask_update);

// Or, you can use the `Promise` API.
updateHarvestTask(updateHarvestTaskVars).then((response) => {
  const data = response.data;
  console.log(data.harvestTask_update);
});
```

### Using `UpdateHarvestTask`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateHarvestTaskRef, UpdateHarvestTaskVariables } from '@dataconnect/generated';

// The `UpdateHarvestTask` mutation requires an argument of type `UpdateHarvestTaskVariables`:
const updateHarvestTaskVars: UpdateHarvestTaskVariables = {
  id: ..., 
  status: ..., // optional
  scheduledDate: ..., // optional
  assignedTeamName: ..., // optional
  yieldWeight: ..., // optional
};

// Call the `updateHarvestTaskRef()` function to get a reference to the mutation.
const ref = updateHarvestTaskRef(updateHarvestTaskVars);
// Variables can be defined inline as well.
const ref = updateHarvestTaskRef({ id: ..., status: ..., scheduledDate: ..., assignedTeamName: ..., yieldWeight: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateHarvestTaskRef(dataConnect, updateHarvestTaskVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.harvestTask_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.harvestTask_update);
});
```

## DeleteHarvestTask
You can execute the `DeleteHarvestTask` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteHarvestTask(vars: DeleteHarvestTaskVariables): MutationPromise<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;

interface DeleteHarvestTaskRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteHarvestTaskVariables): MutationRef<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;
}
export const deleteHarvestTaskRef: DeleteHarvestTaskRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteHarvestTask(dc: DataConnect, vars: DeleteHarvestTaskVariables): MutationPromise<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;

interface DeleteHarvestTaskRef {
  ...
  (dc: DataConnect, vars: DeleteHarvestTaskVariables): MutationRef<DeleteHarvestTaskData, DeleteHarvestTaskVariables>;
}
export const deleteHarvestTaskRef: DeleteHarvestTaskRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteHarvestTaskRef:
```typescript
const name = deleteHarvestTaskRef.operationName;
console.log(name);
```

### Variables
The `DeleteHarvestTask` mutation requires an argument of type `DeleteHarvestTaskVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteHarvestTaskVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteHarvestTask` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteHarvestTaskData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteHarvestTaskData {
  harvestTask_delete?: HarvestTask_Key | null;
}
```
### Using `DeleteHarvestTask`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteHarvestTask, DeleteHarvestTaskVariables } from '@dataconnect/generated';

// The `DeleteHarvestTask` mutation requires an argument of type `DeleteHarvestTaskVariables`:
const deleteHarvestTaskVars: DeleteHarvestTaskVariables = {
  id: ..., 
};

// Call the `deleteHarvestTask()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteHarvestTask(deleteHarvestTaskVars);
// Variables can be defined inline as well.
const { data } = await deleteHarvestTask({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteHarvestTask(dataConnect, deleteHarvestTaskVars);

console.log(data.harvestTask_delete);

// Or, you can use the `Promise` API.
deleteHarvestTask(deleteHarvestTaskVars).then((response) => {
  const data = response.data;
  console.log(data.harvestTask_delete);
});
```

### Using `DeleteHarvestTask`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteHarvestTaskRef, DeleteHarvestTaskVariables } from '@dataconnect/generated';

// The `DeleteHarvestTask` mutation requires an argument of type `DeleteHarvestTaskVariables`:
const deleteHarvestTaskVars: DeleteHarvestTaskVariables = {
  id: ..., 
};

// Call the `deleteHarvestTaskRef()` function to get a reference to the mutation.
const ref = deleteHarvestTaskRef(deleteHarvestTaskVars);
// Variables can be defined inline as well.
const ref = deleteHarvestTaskRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteHarvestTaskRef(dataConnect, deleteHarvestTaskVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.harvestTask_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.harvestTask_delete);
});
```

## CreateYieldRecord
You can execute the `CreateYieldRecord` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createYieldRecord(vars: CreateYieldRecordVariables): MutationPromise<CreateYieldRecordData, CreateYieldRecordVariables>;

interface CreateYieldRecordRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateYieldRecordVariables): MutationRef<CreateYieldRecordData, CreateYieldRecordVariables>;
}
export const createYieldRecordRef: CreateYieldRecordRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createYieldRecord(dc: DataConnect, vars: CreateYieldRecordVariables): MutationPromise<CreateYieldRecordData, CreateYieldRecordVariables>;

interface CreateYieldRecordRef {
  ...
  (dc: DataConnect, vars: CreateYieldRecordVariables): MutationRef<CreateYieldRecordData, CreateYieldRecordVariables>;
}
export const createYieldRecordRef: CreateYieldRecordRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createYieldRecordRef:
```typescript
const name = createYieldRecordRef.operationName;
console.log(name);
```

### Variables
The `CreateYieldRecord` mutation requires an argument of type `CreateYieldRecordVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateYieldRecordVariables {
  time: TimestampString;
  weight: number;
  grade: string;
  taskId: UUIDString;
  notes?: string | null;
  storageUnitId?: string | null;
}
```
### Return Type
Recall that executing the `CreateYieldRecord` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateYieldRecordData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateYieldRecordData {
  yieldRecord_insert: YieldRecord_Key;
}
```
### Using `CreateYieldRecord`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createYieldRecord, CreateYieldRecordVariables } from '@dataconnect/generated';

// The `CreateYieldRecord` mutation requires an argument of type `CreateYieldRecordVariables`:
const createYieldRecordVars: CreateYieldRecordVariables = {
  time: ..., 
  weight: ..., 
  grade: ..., 
  taskId: ..., 
  notes: ..., // optional
  storageUnitId: ..., // optional
};

// Call the `createYieldRecord()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createYieldRecord(createYieldRecordVars);
// Variables can be defined inline as well.
const { data } = await createYieldRecord({ time: ..., weight: ..., grade: ..., taskId: ..., notes: ..., storageUnitId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createYieldRecord(dataConnect, createYieldRecordVars);

console.log(data.yieldRecord_insert);

// Or, you can use the `Promise` API.
createYieldRecord(createYieldRecordVars).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord_insert);
});
```

### Using `CreateYieldRecord`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createYieldRecordRef, CreateYieldRecordVariables } from '@dataconnect/generated';

// The `CreateYieldRecord` mutation requires an argument of type `CreateYieldRecordVariables`:
const createYieldRecordVars: CreateYieldRecordVariables = {
  time: ..., 
  weight: ..., 
  grade: ..., 
  taskId: ..., 
  notes: ..., // optional
  storageUnitId: ..., // optional
};

// Call the `createYieldRecordRef()` function to get a reference to the mutation.
const ref = createYieldRecordRef(createYieldRecordVars);
// Variables can be defined inline as well.
const ref = createYieldRecordRef({ time: ..., weight: ..., grade: ..., taskId: ..., notes: ..., storageUnitId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createYieldRecordRef(dataConnect, createYieldRecordVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.yieldRecord_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord_insert);
});
```

## UpdateYieldRecord
You can execute the `UpdateYieldRecord` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateYieldRecord(vars: UpdateYieldRecordVariables): MutationPromise<UpdateYieldRecordData, UpdateYieldRecordVariables>;

interface UpdateYieldRecordRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateYieldRecordVariables): MutationRef<UpdateYieldRecordData, UpdateYieldRecordVariables>;
}
export const updateYieldRecordRef: UpdateYieldRecordRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateYieldRecord(dc: DataConnect, vars: UpdateYieldRecordVariables): MutationPromise<UpdateYieldRecordData, UpdateYieldRecordVariables>;

interface UpdateYieldRecordRef {
  ...
  (dc: DataConnect, vars: UpdateYieldRecordVariables): MutationRef<UpdateYieldRecordData, UpdateYieldRecordVariables>;
}
export const updateYieldRecordRef: UpdateYieldRecordRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateYieldRecordRef:
```typescript
const name = updateYieldRecordRef.operationName;
console.log(name);
```

### Variables
The `UpdateYieldRecord` mutation requires an argument of type `UpdateYieldRecordVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateYieldRecordVariables {
  id: UUIDString;
  totalWeight?: number | null;
  qualityGrade?: string | null;
  notes?: string | null;
  storageUnitId?: string | null;
}
```
### Return Type
Recall that executing the `UpdateYieldRecord` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateYieldRecordData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateYieldRecordData {
  yieldRecord_update?: YieldRecord_Key | null;
}
```
### Using `UpdateYieldRecord`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateYieldRecord, UpdateYieldRecordVariables } from '@dataconnect/generated';

// The `UpdateYieldRecord` mutation requires an argument of type `UpdateYieldRecordVariables`:
const updateYieldRecordVars: UpdateYieldRecordVariables = {
  id: ..., 
  totalWeight: ..., // optional
  qualityGrade: ..., // optional
  notes: ..., // optional
  storageUnitId: ..., // optional
};

// Call the `updateYieldRecord()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateYieldRecord(updateYieldRecordVars);
// Variables can be defined inline as well.
const { data } = await updateYieldRecord({ id: ..., totalWeight: ..., qualityGrade: ..., notes: ..., storageUnitId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateYieldRecord(dataConnect, updateYieldRecordVars);

console.log(data.yieldRecord_update);

// Or, you can use the `Promise` API.
updateYieldRecord(updateYieldRecordVars).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord_update);
});
```

### Using `UpdateYieldRecord`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateYieldRecordRef, UpdateYieldRecordVariables } from '@dataconnect/generated';

// The `UpdateYieldRecord` mutation requires an argument of type `UpdateYieldRecordVariables`:
const updateYieldRecordVars: UpdateYieldRecordVariables = {
  id: ..., 
  totalWeight: ..., // optional
  qualityGrade: ..., // optional
  notes: ..., // optional
  storageUnitId: ..., // optional
};

// Call the `updateYieldRecordRef()` function to get a reference to the mutation.
const ref = updateYieldRecordRef(updateYieldRecordVars);
// Variables can be defined inline as well.
const ref = updateYieldRecordRef({ id: ..., totalWeight: ..., qualityGrade: ..., notes: ..., storageUnitId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateYieldRecordRef(dataConnect, updateYieldRecordVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.yieldRecord_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord_update);
});
```

## DeleteYieldRecord
You can execute the `DeleteYieldRecord` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteYieldRecord(vars: DeleteYieldRecordVariables): MutationPromise<DeleteYieldRecordData, DeleteYieldRecordVariables>;

interface DeleteYieldRecordRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteYieldRecordVariables): MutationRef<DeleteYieldRecordData, DeleteYieldRecordVariables>;
}
export const deleteYieldRecordRef: DeleteYieldRecordRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteYieldRecord(dc: DataConnect, vars: DeleteYieldRecordVariables): MutationPromise<DeleteYieldRecordData, DeleteYieldRecordVariables>;

interface DeleteYieldRecordRef {
  ...
  (dc: DataConnect, vars: DeleteYieldRecordVariables): MutationRef<DeleteYieldRecordData, DeleteYieldRecordVariables>;
}
export const deleteYieldRecordRef: DeleteYieldRecordRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteYieldRecordRef:
```typescript
const name = deleteYieldRecordRef.operationName;
console.log(name);
```

### Variables
The `DeleteYieldRecord` mutation requires an argument of type `DeleteYieldRecordVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteYieldRecordVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteYieldRecord` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteYieldRecordData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteYieldRecordData {
  yieldRecord_delete?: YieldRecord_Key | null;
}
```
### Using `DeleteYieldRecord`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteYieldRecord, DeleteYieldRecordVariables } from '@dataconnect/generated';

// The `DeleteYieldRecord` mutation requires an argument of type `DeleteYieldRecordVariables`:
const deleteYieldRecordVars: DeleteYieldRecordVariables = {
  id: ..., 
};

// Call the `deleteYieldRecord()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteYieldRecord(deleteYieldRecordVars);
// Variables can be defined inline as well.
const { data } = await deleteYieldRecord({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteYieldRecord(dataConnect, deleteYieldRecordVars);

console.log(data.yieldRecord_delete);

// Or, you can use the `Promise` API.
deleteYieldRecord(deleteYieldRecordVars).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord_delete);
});
```

### Using `DeleteYieldRecord`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteYieldRecordRef, DeleteYieldRecordVariables } from '@dataconnect/generated';

// The `DeleteYieldRecord` mutation requires an argument of type `DeleteYieldRecordVariables`:
const deleteYieldRecordVars: DeleteYieldRecordVariables = {
  id: ..., 
};

// Call the `deleteYieldRecordRef()` function to get a reference to the mutation.
const ref = deleteYieldRecordRef(deleteYieldRecordVars);
// Variables can be defined inline as well.
const ref = deleteYieldRecordRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteYieldRecordRef(dataConnect, deleteYieldRecordVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.yieldRecord_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.yieldRecord_delete);
});
```

