<?php

use Valet\Drivers\BasicValetDriver;

// Serves /chords from chords.html, like Spacefast and `npx serve` do.
class LocalValetDriver extends BasicValetDriver
{
	public function isStaticFile(string $sitePath, string $siteName, string $uri)
	{
		$page = $sitePath . rtrim($uri, '/') . '.html';
		if ('/' !== $uri && is_file($page)) {
			return $page;
		}
		return parent::isStaticFile($sitePath, $siteName, $uri);
	}
}
