/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const { getPlatform } = require('../capabilities');
const x = require('./x');
const instagram = require('./instagram');
const discord = require('./discord');
const reddit = require('./reddit');
const youtube = require('./youtube');
const tiktok = require('./tiktok');
const { xiaohongshu, wechatChannels } = require('./manual');
const wechatMp = require('./wechat-mp');
const bilibili = require('./bilibili');
const douyin = require('./douyin');
const kuaishou = require('./kuaishou');

const CONNECTORS = Object.freeze({
  x,
  instagram,
  discord,
  reddit,
  youtube,
  tiktok,
  xiaohongshu,
  wechat_channels: wechatChannels,
  wechat_mp: wechatMp,
  bilibili,
  douyin,
  kuaishou,
});

function listConnectors() {
  return Object.values(CONNECTORS);
}

function getConnector(idOrAlias) {
  const p = getPlatform(idOrAlias);
  return p ? CONNECTORS[p.id] || null : null;
}

function assertConnectorContract(c) {
  if (!c || typeof c !== 'object') throw new Error('connector must be an object');
  if (!c.platform || !getPlatform(c.platform)) {
    throw new Error(`connector platform "${c.platform}" is not in the capability matrix`);
  }
  for (const key of ['capabilities', 'validate', 'publish', 'fetchMetrics']) {
    if (c[key] == null) throw new Error(`connector ${c.platform} is missing ${key}`);
  }
  return c;
}

module.exports = { CONNECTORS, listConnectors, getConnector, assertConnectorContract };
