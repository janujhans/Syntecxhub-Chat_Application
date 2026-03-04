export const getPrivateRoomId = (userA, userB) => {
  const [first, second] = [userA.toString(), userB.toString()].sort();
  return `private:${first}:${second}`;
};

export const getGroupRoomId = (groupId) => `group:${groupId}`;
