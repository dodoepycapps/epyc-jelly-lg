import { tv } from './tv.js';

/**
 * What an LG TV plays by itself, from LG's table for webOS TV 6.0 (2021). Everything else is
 * converted by the server. Differences with the table, on the careful side:
 * - DTS: the table lists it in MKV, but the sets of 2020 to 2022 are reported to have no DTS decoder.
 * - Dolby Vision without an HDR10 base layer: only taken in MP4, not in MKV.
 */
export function deviceProfile(bitrate, options) {
	const audio = 'aac,ac3,eac3,mp3,mp2', dts = tv.version >= 23 ? ',dts,dca' : '';
	const video = tv.webos
		? [
			{ Container: 'mp4,m4v,mov', VideoCodec: 'h264,hevc,av1,mpeg4', AudioCodec: 'aac,ac3,eac3,mp3' },
			{ Container: 'mkv', VideoCodec: 'h264,hevc,av1,vp9,vp8,mpeg4,mpeg2video', AudioCodec: audio + ',pcm_s16le,pcm_s24le' + dts },
			{ Container: 'ts,mpegts,m2ts', VideoCodec: 'h264,hevc,mpeg2video', AudioCodec: audio },
			{ Container: 'avi', VideoCodec: 'h264,mpeg4', AudioCodec: 'mp3,mp2,ac3' },
			{ Container: 'mpg,mpeg', VideoCodec: 'mpeg1video,mpeg2video', AudioCodec: 'mp2,mp3' },
			{ Container: 'vob', VideoCodec: 'mpeg1video,mpeg2video', AudioCodec: 'mp2,ac3' },
			{ Container: 'asf,wmv', VideoCodec: 'vc1,wmv3', AudioCodec: 'wmav2' },
		]
		// A desktop browser, for development
		: [{ Container: 'mp4,m4v', VideoCodec: 'h264', AudioCodec: 'aac,mp3' }, { Container: 'webm', VideoCodec: 'vp8,vp9', AudioCodec: 'vorbis,opus' }];

	const is = (Condition, Property, Value) => ({ Condition, Property, Value, IsRequired: false });
	const ranges = ['SDR', 'HDR10', 'HDR10Plus', 'HLG', 'DOVIWithHDR10', 'DOVIWithHDR10Plus', 'DOVIWithHLG', 'DOVIWithSDR'];
	const size = [is('LessThanEqual', 'Width', tv.uhd ? '4096' : '1920'), is('LessThanEqual', 'Height', tv.uhd ? '2304' : '1088')];
	const codecs = [
		{
			Type: 'Video', Codec: 'h264',
			Conditions: size.concat([
				is('EqualsAny', 'VideoProfile', 'high|main|baseline|constrained baseline'), is('EqualsAny', 'VideoRangeType', 'SDR'),
				is('LessThanEqual', 'VideoLevel', tv.uhd ? '51' : '42'), is('LessThanEqual', 'VideoBitDepth', '8'),
			]),
		},
		{
			Type: 'Video', Codec: 'hevc',
			Conditions: size.concat([
				is('EqualsAny', 'VideoProfile', 'main|main 10'), is('LessThanEqual', 'VideoLevel', tv.uhd ? '153' : '123'), is('NotEquals', 'IsInterlaced', 'true'),
			]),
		},
		{ Type: 'Video', Codec: 'hevc', Container: 'mp4,m4v,mov', Conditions: [is('EqualsAny', 'VideoRangeType', ranges.concat(tv.dolbyVision ? ['DOVI'] : []).join('|'))] },
		{ Type: 'Video', Codec: 'hevc', Container: '-mp4,m4v,mov', Conditions: [is('EqualsAny', 'VideoRangeType', ranges.join('|'))] },
		{ Type: 'Video', Codec: 'vp9,av1', Conditions: size.concat([is('EqualsAny', 'VideoRangeType', 'SDR|HDR10|HLG')]) },
		{ Type: 'VideoAudio', Codec: 'aac,mp3', Conditions: [is('LessThanEqual', 'AudioChannels', tv.webos ? '6' : '2')] },
	];
	// Without a way to pick a track inside the file, another track than the first is remuxed by the server
	if (!options.audioTracks) codecs.push({ Type: 'VideoAudio', Conditions: [is('Equals', 'IsSecondaryAudio', 'false')] });

	return {
		MaxStreamingBitrate: bitrate,
		MaxStaticBitrate: bitrate,
		DirectPlayProfiles: video.map(p => Object.assign({ Type: 'Video' }, p)),
		TranscodingProfiles: [{
			Type: 'Video', Context: 'Streaming', Protocol: 'hls', Container: 'ts', VideoCodec: tv.webos ? 'h264,hevc' : 'h264',
			AudioCodec: tv.webos ? 'aac,ac3,eac3,mp3' : 'aac,mp3', MaxAudioChannels: tv.webos ? '6' : '2', MinSegments: 1, BreakOnNonKeyFrames: false,
		}],
		CodecProfiles: codecs,
		ContainerProfiles: [],
		// Text is drawn by the app itself; pictures (PGS, DVD) are burnt in by the server
		SubtitleProfiles: [{ Format: 'vtt', Method: 'External' }, { Format: 'webvtt', Method: 'External' }]
			.concat(['pgssub', 'dvdsub', 'dvbsub', 'xsub'].map(Format => ({ Format, Method: 'Encode' }))),
	};
}
