import { BlockList, isIPv4 } from "node:net";

const nonPublic = new BlockList();
nonPublic.addSubnet("0.0.0.0", 8);
nonPublic.addSubnet("10.0.0.0", 8);
nonPublic.addSubnet("100.64.0.0", 10);
nonPublic.addSubnet("127.0.0.0", 8);
nonPublic.addSubnet("169.254.0.0", 16);
nonPublic.addSubnet("172.16.0.0", 12);
nonPublic.addSubnet("192.0.0.0", 24);
nonPublic.addSubnet("192.0.2.0", 24);
nonPublic.addSubnet("192.88.99.0", 24);
nonPublic.addSubnet("192.168.0.0", 16);
nonPublic.addSubnet("198.18.0.0", 15);
nonPublic.addSubnet("198.51.100.0", 24);
nonPublic.addSubnet("203.0.113.0", 24);
nonPublic.addSubnet("224.0.0.0", 3);

export function isPublicMediaAddress(address: string) {
  return isIPv4(address) && !nonPublic.check(address);
}
