# Basic Usage

Always prioritize using a supported framework over using the generated SDK
directly. Supported frameworks simplify the developer experience and help ensure
best practices are followed.




### React
For each operation, there is a wrapper hook that can be used to call the operation.

Here are all of the hooks that get generated:
```ts
import { useCreateFarm, useUpdateFarm, useDeleteFarm, useCreateZone, useUpdateZone, useDeleteZone, useCreateSensor, useUpdateSensor, useDeleteSensor, useCreateHarvestTask } from '@dataconnect/generated/react';
// The types of these hooks are available in react/index.d.ts

const { data, isPending, isSuccess, isError, error } = useCreateFarm(createFarmVars);

const { data, isPending, isSuccess, isError, error } = useUpdateFarm(updateFarmVars);

const { data, isPending, isSuccess, isError, error } = useDeleteFarm(deleteFarmVars);

const { data, isPending, isSuccess, isError, error } = useCreateZone(createZoneVars);

const { data, isPending, isSuccess, isError, error } = useUpdateZone(updateZoneVars);

const { data, isPending, isSuccess, isError, error } = useDeleteZone(deleteZoneVars);

const { data, isPending, isSuccess, isError, error } = useCreateSensor(createSensorVars);

const { data, isPending, isSuccess, isError, error } = useUpdateSensor(updateSensorVars);

const { data, isPending, isSuccess, isError, error } = useDeleteSensor(deleteSensorVars);

const { data, isPending, isSuccess, isError, error } = useCreateHarvestTask(createHarvestTaskVars);

```

Here's an example from a different generated SDK:

```ts
import { useListAllMovies } from '@dataconnect/generated/react';

function MyComponent() {
  const { isLoading, data, error } = useListAllMovies();
  if(isLoading) {
    return <div>Loading...</div>
  }
  if(error) {
    return <div> An Error Occurred: {error} </div>
  }
}

// App.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MyComponent from './my-component';

function App() {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
    <MyComponent />
  </QueryClientProvider>
}
```



## Advanced Usage
If a user is not using a supported framework, they can use the generated SDK directly.

Here's an example of how to use it with the first 5 operations:

```js
import { createFarm, updateFarm, deleteFarm, createZone, updateZone, deleteZone, createSensor, updateSensor, deleteSensor, createHarvestTask } from '@dataconnect/generated';


// Operation CreateFarm:  For variables, look at type CreateFarmVars in ../index.d.ts
const { data } = await CreateFarm(dataConnect, createFarmVars);

// Operation UpdateFarm:  For variables, look at type UpdateFarmVars in ../index.d.ts
const { data } = await UpdateFarm(dataConnect, updateFarmVars);

// Operation DeleteFarm:  For variables, look at type DeleteFarmVars in ../index.d.ts
const { data } = await DeleteFarm(dataConnect, deleteFarmVars);

// Operation CreateZone:  For variables, look at type CreateZoneVars in ../index.d.ts
const { data } = await CreateZone(dataConnect, createZoneVars);

// Operation UpdateZone:  For variables, look at type UpdateZoneVars in ../index.d.ts
const { data } = await UpdateZone(dataConnect, updateZoneVars);

// Operation DeleteZone:  For variables, look at type DeleteZoneVars in ../index.d.ts
const { data } = await DeleteZone(dataConnect, deleteZoneVars);

// Operation CreateSensor:  For variables, look at type CreateSensorVars in ../index.d.ts
const { data } = await CreateSensor(dataConnect, createSensorVars);

// Operation UpdateSensor:  For variables, look at type UpdateSensorVars in ../index.d.ts
const { data } = await UpdateSensor(dataConnect, updateSensorVars);

// Operation DeleteSensor:  For variables, look at type DeleteSensorVars in ../index.d.ts
const { data } = await DeleteSensor(dataConnect, deleteSensorVars);

// Operation CreateHarvestTask:  For variables, look at type CreateHarvestTaskVars in ../index.d.ts
const { data } = await CreateHarvestTask(dataConnect, createHarvestTaskVars);


```