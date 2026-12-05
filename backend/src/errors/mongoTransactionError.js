export function isReplicaSetRequired(error) {
  return error?.code === 20
    || /Transaction numbers are only allowed|replica set|mongos/i.test(error?.message || "");
}
