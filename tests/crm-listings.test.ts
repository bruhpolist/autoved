import test from "node:test";
import assert from "node:assert/strict";
import { emptyVehicle, validateVehicleShape, type VehicleRecord } from "../lib/domain/crm/vehicles";
import { filterListings, listingFilterOptions } from "../lib/domain/crm/listings";
import { MAX_VEHICLE_PHOTOS } from "../lib/domain/vehicles/media";
function record(id: string, make: string, model: string, year: number, price: number): VehicleRecord {
  const draft = emptyVehicle(id);
  draft.identity = {make,model,year}; draft.pricing.amount = price;
  return {id,slug:id,draft,published:null,visible:false,version:1,updatedAt:"2026-11-10",publishedAt:null};
}
const records = [record("one","Toyota","RAV4",2021,25000),record("two","Toyota","Camry",2020,22000),record("three","BMW","X3",2022,30000)];
test("listing filters cascade through inventory and combine with search, state and sorting", () => {
  assert.deepEqual(listingFilterOptions(records,{make:"Toyota"},"model").map(option => option.value),["Camry","RAV4"]);
  assert.deepEqual(listingFilterOptions(records,{make:"Toyota",model:"RAV4"},"year").map(option => option.value),["2021"]);
  assert.deepEqual(filterListings(records,{make:"Toyota",year:"2021",status:"draft",q:"rav"}).map(record => record.id),["one"]);
  assert.deepEqual(filterListings(records,{sort:"price-asc"}).map(record => record.id),["two","one","three"]);
  assert.equal(filterListings(records,{make:"BMW",model:"RAV4"}).length,0);
  assert.equal(filterListings(records,{status:"published"}).length,0);
});
test("vehicle validation accepts 15 photographs and rejects a sixteenth", () => {
  const vehicle = emptyVehicle("photo-limit");
  vehicle.media = Array.from({length:MAX_VEHICLE_PHOTOS},(_,index) => ({id:`photo-${index}`,type:"image",url:"https://images.unsplash.com/test",alt:"Автомобиль",sortOrder:index,isPrimary:index===0}));
  assert.doesNotThrow(() => validateVehicleShape(vehicle));
  vehicle.media.push({...vehicle.media[0],id:"sixteenth",isPrimary:false});
  assert.throws(() => validateVehicleShape(vehicle),/фотографии/);
});
